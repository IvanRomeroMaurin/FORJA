import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DatabaseModule } from './database/database.module';
import { ActivityModule } from './modules/activity/activity.module';
import { AuthModule } from './modules/auth/auth.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { HealthModule } from './modules/health/health.module';
import { ProfileModule } from './modules/profile/profile.module';
import { RoutinesModule } from './modules/routines/routines.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    DatabaseModule,
    HealthModule,
    ProfileModule,
    AuthModule,
    ExercisesModule,
    RoutinesModule,
    WorkoutsModule,
    ActivityModule,
  ],
})
export class AppModule {}
