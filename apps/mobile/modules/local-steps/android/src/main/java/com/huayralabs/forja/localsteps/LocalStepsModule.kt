package com.huayralabs.forja.localsteps

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.fitness.FitnessLocal
import com.google.android.gms.fitness.LocalRecordingClient
import com.google.android.gms.fitness.data.LocalDataType
import com.google.android.gms.fitness.data.LocalField
import com.google.android.gms.fitness.request.LocalDataReadRequest
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.TimeUnit

/**
 * Módulo nativo local de pasos en Android:
 * - Segundo plano + historial de hasta 7-10 días vía `LocalRecordingClient` (sin Google Fit ni Health Connect).
 * - Conteo en vivo paso a paso mientras la pantalla `Hoy` está visible vía `Sensor.TYPE_STEP_COUNTER`
 *   (con respaldo en `TYPE_STEP_DETECTOR`), apagándose al salir para no consumir batería.
 */
class LocalStepsModule : Module() {
  private val reactContext: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var sensorManager: SensorManager? = null
  private var liveListener: SensorEventListener? = null
  private var baselineCounter: Long? = null
  private var detectorSteps: Int = 0

  override fun definition() = ModuleDefinition {
    Name("ForjaLocalSteps")

    Events("onLiveSteps")

    Function("isAvailable") {
      return@Function isPlayServicesReady(reactContext)
    }

    Function("hasPermission") {
      return@Function hasActivityRecognitionPermission(reactContext)
    }

    Function("startLiveSteps") {
      return@Function startLiveStepsInternal(reactContext)
    }

    Function("stopLiveSteps") {
      stopLiveStepsInternal()
    }

    OnDestroy {
      stopLiveStepsInternal()
    }

    AsyncFunction("subscribeAsync") { promise: Promise ->
      val context = reactContext
      if (!isPlayServicesReady(context)) {
        promise.reject("E_UNAVAILABLE", "Google Play Services no soporta LocalRecordingClient.", null)
        return@AsyncFunction
      }
      if (!hasActivityRecognitionPermission(context)) {
        promise.reject("E_PERMISSION", "Falta permiso ACTIVITY_RECOGNITION.", null)
        return@AsyncFunction
      }
      FitnessLocal.getLocalRecordingClient(context)
        .subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA)
        .addOnSuccessListener { promise.resolve(true) }
        .addOnFailureListener { e ->
          promise.reject("E_SUBSCRIBE", e.message ?: "No se pudo activar la grabación local de pasos.", e)
        }
    }

    AsyncFunction("readStepsForRangeAsync") { startEpochMs: Double, endEpochMs: Double, promise: Promise ->
      val context = reactContext
      if (!isPlayServicesReady(context)) {
        promise.reject("E_UNAVAILABLE", "Google Play Services no soporta LocalRecordingClient.", null)
        return@AsyncFunction
      }
      if (!hasActivityRecognitionPermission(context)) {
        promise.reject("E_PERMISSION", "Falta permiso ACTIVITY_RECOGNITION.", null)
        return@AsyncFunction
      }
      val startMs = startEpochMs.toLong()
      val endMs = endEpochMs.toLong()
      if (endMs <= startMs) {
        promise.resolve(0)
        return@AsyncFunction
      }

      val readRequest = LocalDataReadRequest.Builder()
        .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
        .bucketByTime(1, TimeUnit.DAYS)
        .setTimeRange(startMs, endMs, TimeUnit.MILLISECONDS)
        .build()

      FitnessLocal.getLocalRecordingClient(context)
        .readData(readRequest)
        .addOnSuccessListener { response ->
          var total = 0
          for (bucket in response.buckets) {
            for (dataSet in bucket.dataSets) {
              for (dataPoint in dataSet.dataPoints) {
                total += dataPoint.getValue(LocalField.FIELD_STEPS).asInt()
              }
            }
          }
          promise.resolve(total)
        }
        .addOnFailureListener { e ->
          promise.reject("E_READ_STEPS", e.message ?: "No se pudieron leer los pasos locales.", e)
        }
    }
  }

  private fun startLiveStepsInternal(context: Context): Boolean {
    if (!hasActivityRecognitionPermission(context)) {
      return false
    }
    if (liveListener != null) {
      return true
    }
    val manager = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager ?: return false
    val sensor =
      manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        ?: manager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)
        ?: return false

    baselineCounter = null
    detectorSteps = 0

    val listener = object : SensorEventListener {
      override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type == Sensor.TYPE_STEP_COUNTER) {
          val current = event.values.firstOrNull()?.toLong() ?: return
          val base = baselineCounter
          if (base == null || current < base) {
            baselineCounter = current
            return
          }
          val delta = (current - base).toInt()
          if (delta > 0) {
            sendEvent("onLiveSteps", mapOf("delta" to delta))
          }
        } else if (event.sensor.type == Sensor.TYPE_STEP_DETECTOR) {
          detectorSteps += event.values.size.coerceAtLeast(1)
          sendEvent("onLiveSteps", mapOf("delta" to detectorSteps))
        }
      }

      override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        // Sin acción necesaria.
      }
    }

    val registered = manager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_UI, 0)
    if (registered) {
      sensorManager = manager
      liveListener = listener
    }
    return registered
  }

  private fun stopLiveStepsInternal() {
    val listener = liveListener ?: return
    sensorManager?.unregisterListener(listener)
    liveListener = null
    sensorManager = null
    baselineCounter = null
    detectorSteps = 0
  }

  private fun isPlayServicesReady(context: Context): Boolean {
    return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(
      context,
      LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE,
    ) == ConnectionResult.SUCCESS
  }

  private fun hasActivityRecognitionPermission(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      return true
    }
    return ContextCompat.checkSelfPermission(
      context,
      Manifest.permission.ACTIVITY_RECOGNITION,
    ) == PackageManager.PERMISSION_GRANTED
  }
}
