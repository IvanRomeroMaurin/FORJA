import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CheckHealthUseCase } from '../../application/use-cases/check-health.use-case';

@Controller('health')
export class HealthController {
  constructor(private readonly checkHealthUseCase: CheckHealthUseCase) {}

  @Get('live')
  getLiveness() {
    return {
      status: 'ok',
      service: 'forja-api',
      timestamp: new Date().toISOString(),
      uptimeSec: Math.floor(process.uptime()),
    };
  }

  @Get()
  async getHealth(@Res() res: Response): Promise<void> {
    const result = await this.checkHealthUseCase.execute();
    const statusCode = result.healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;

    res.status(statusCode).json({
      status: result.status,
      service: result.service,
      timestamp: result.timestamp,
      uptimeSec: result.uptimeSec,
      checks: result.checks,
    });
  }
}
