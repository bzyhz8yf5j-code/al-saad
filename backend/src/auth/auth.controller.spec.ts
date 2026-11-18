import { ServiceUnavailableException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import type { RegisterDto } from './dto/register.dto';

describe('Production registration recovery availability', () => {
  const dto = { email: 'member@example.test', phone: '+9647000000000' } as RegisterDto;

  function setup(environment: Record<string, string>) {
    const auth = { register: jest.fn().mockResolvedValue({}) };
    const config = { get: jest.fn((key: string) => environment[key]) };
    const args = [auth, {}, config] as unknown as ConstructorParameters<typeof AuthController>;
    return { controller: new AuthController(...args), auth };
  }

  it('accepts phone registration with email recovery without an SMS provider', async () => {
    const { controller, auth } = setup({
      DEPLOYMENT_ENV: 'production', SMTP_HOST: 'smtp.example.test',
      SMTP_USER: 'test-user', SMTP_PASSWORD: 'test-password',
    });
    await controller.register(dto);
    expect(auth.register).toHaveBeenCalledWith(dto);
  });

  it('rejects phone-only registration without an SMS provider', () => {
    const { controller, auth } = setup({ DEPLOYMENT_ENV: 'production' });
    expect(() => controller.register({ ...dto, email: undefined }))
      .toThrow(ServiceUnavailableException);
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('rejects dual-contact registration when neither channel is configured', () => {
    const { controller, auth } = setup({ DEPLOYMENT_ENV: 'production', SMTP_HOST: 'smtp.example.test' });
    expect(() => controller.register(dto)).toThrow(ServiceUnavailableException);
    expect(auth.register).not.toHaveBeenCalled();
  });
});
