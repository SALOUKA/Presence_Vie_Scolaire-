import { Body, Controller, Get, HttpCode, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AdminAuthService } from './admin-auth.service';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';

class AdminLoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

@Controller('admin-auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: AdminLoginDto) {
    const superAdmin = await this.adminAuthService.validateSuperAdmin(dto.email, dto.password);
    if (!superAdmin) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect.');
    }
    return this.adminAuthService.login(superAdmin);
  }

  @Get('me')
  @Roles('super_admin')
  async me(@CurrentUser() user: AuthenticatedUser) {
    return this.adminAuthService.me(user.userId);
  }
}
