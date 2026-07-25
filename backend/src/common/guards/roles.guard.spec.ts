import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function makeContext(user: { role: string } | undefined): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it("autorise l'accès quand aucun rôle n'est requis sur la route", () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(makeContext({ role: 'enseignant' }))).toBe(true);
  });

  it("autorise l'accès quand le rôle de l'utilisateur fait partie des rôles requis", () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['enseignant', 'vie_scolaire']) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(makeContext({ role: 'enseignant' }))).toBe(true);
  });

  it("refuse l'accès quand le rôle de l'utilisateur n'est pas dans la liste requise", () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['admin', 'vie_scolaire']) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(makeContext({ role: 'parent' }))).toBe(false);
  });

  it("refuse l'accès quand il n'y a pas d'utilisateur authentifié sur la requête", () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['enseignant']) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(makeContext(undefined))).toBe(false);
  });
});
