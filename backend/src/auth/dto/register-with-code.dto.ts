import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterWithCodeDto {
  @IsString()
  code!: string;

  @IsString()
  nomComplet!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsString()
  telephone?: string;
}
