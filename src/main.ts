import "reflect-metadata";
import { Body, Controller, Get, HttpException, HttpStatus, Injectable, Module, Param, Post, Put } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { evaluateFlag, type EvaluationContext, type FeatureFlag, type TargetingRule } from "./evaluator";

interface AuditEntry {
  flagKey: string;
  action: "UPSERT";
  enabled: boolean;
  rolloutPercentage: number;
  timestampIso: string;
}

@Injectable()
class FlagService {
  private readonly flags = new Map<string, FeatureFlag>();
  private readonly auditLog: AuditEntry[] = [];

  list(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  getAuditLog(): AuditEntry[] {
    return [...this.auditLog].reverse();
  }

  upsert(key: string, enabled: boolean, rolloutPercentage: number, rules: TargetingRule[]): FeatureFlag {
    if (rolloutPercentage < 0 || rolloutPercentage > 100) {
      throw new HttpException("rolloutPercentage must be between 0 and 100", HttpStatus.BAD_REQUEST);
    }
    const now = new Date().toISOString();
    const flag: FeatureFlag = { key, enabled, rolloutPercentage, rules, updatedAtIso: now };
    this.flags.set(key, flag);
    this.auditLog.push({ flagKey: key, action: "UPSERT", enabled, rolloutPercentage, timestampIso: now });
    return flag;
  }

  evaluate(key: string, context: EvaluationContext) {
    const flag = this.flags.get(key);
    if (!flag) {
      throw new HttpException(`Flag '${key}' not found`, HttpStatus.NOT_FOUND);
    }
    return evaluateFlag(flag, context);
  }
}

@Controller("api/v1")
class FlagController {
  constructor(private readonly service: FlagService) {}

  @Get("health")
  health() {
    return { status: "UP", flags: this.service.list().length };
  }

  @Get("flags")
  list() {
    return this.service.list();
  }

  @Get("audit")
  audit() {
    return this.service.getAuditLog();
  }

  @Put("flags/:key")
  upsert(
    @Param("key") key: string,
    @Body() body: { enabled: boolean; rolloutPercentage?: number; rules?: TargetingRule[] },
  ) {
    return this.service.upsert(key, Boolean(body.enabled), body.rolloutPercentage ?? 0, body.rules ?? []);
  }

  @Post("flags/:key/evaluate")
  evaluate(@Param("key") key: string, @Body() body: EvaluationContext) {
    if (!body?.userId) {
      throw new HttpException("userId is required", HttpStatus.BAD_REQUEST);
    }
    return this.service.evaluate(key, body);
  }
}

@Module({
  controllers: [FlagController],
  providers: [FlagService],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  const port = Number(process.env.PORT ?? 3030);
  await app.listen(port);
  console.log(`ts-feature-flag-platform listening on http://localhost:${port}`);
}

void bootstrap();
