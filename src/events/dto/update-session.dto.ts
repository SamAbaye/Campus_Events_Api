import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { SessionMode } from '../events.types.js';

export class UpdateSessionDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  startAt?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  endAt?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  room?: string;

  @IsOptional()
  @IsIn(['Online', 'Offline', 'Canceled'])
  mode?: SessionMode;
}
