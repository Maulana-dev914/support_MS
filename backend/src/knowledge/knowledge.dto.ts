import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { KnowledgeStatus } from "@prisma/client";
export class CreateKnowledgeDto {
  @IsString() @MinLength(4) @MaxLength(180) title!: string;
  @IsString() @MinLength(10) @MaxLength(500) summary!: string;
  @IsString() @MinLength(20) @MaxLength(30000) body!: string;
  @IsString() @MinLength(2) @MaxLength(80) category!: string;
}
export class UpdateKnowledgeDto {
  @IsOptional() @IsString() @MinLength(4) @MaxLength(180) title?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(500) summary?: string;
  @IsOptional() @IsString() @MinLength(20) @MaxLength(30000) body?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) category?: string;
  @IsOptional() @IsEnum(KnowledgeStatus) status?: KnowledgeStatus;
}