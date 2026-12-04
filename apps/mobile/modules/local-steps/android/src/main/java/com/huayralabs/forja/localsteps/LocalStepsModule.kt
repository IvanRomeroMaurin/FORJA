package com.huayralabs.forja.localsteps

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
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
 * Módulo nativo local sobre la Recording API local de Google Play Services (`LocalRecordingClient`).
 * Cuenta pasos en segundo plano usando el hardware del dispositivo sin cuenta de Google,
 * sin notificación persistente y sin depender de apps externas como Google Fit o Health Connect.
 */
class LocalStepsModule : Module() {
  private val reactContext: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ForjaLocalSteps")

    Function("isAvailable") {
      return@Function isPlayServicesReady(reactContext)
    }

    Function("hasPermission") {
      return@Function hasActivityRecognitionPermission(reactContext)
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
