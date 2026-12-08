jest.mock('../../src/repositories/user.repository');
jest.mock('../../src/security/password');
jest.mock('../../src/security/token');

const authService = require('../../src/services/auth.service');
const userService = require('../../src/services/user.service');
const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');

describe('auth.service and user.service (mocked repositories)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('register hashes password and always assigns PLAYER role', async () => {
    password.hash.mockResolvedValue('$2b$10$hashedvalue');
    userRepository.create.mockImplementation(async (data) => ({ user_id: 12, ...data }));

    const created = await authService.register({
      school_id: '2098-0001',
      full_name: 'Unit Player',
      email: 'unit@cardclash.test',
      password: 'Password123!',
    });

    expect(password.hash).toHaveBeenCalledWith('Password123!');
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        school_id: '2098-0001',
        role: 'PLAYER',
        password_hash: '$2b$10$hashedvalue',
      })
    );
    expect(created.role).toBe('PLAYER');
  });

  test('unknown school_id and wrong password throw identical 401 INVALID_CREDENTIALS', async () => {
    userRepository.findForLogin.mockResolvedValueOnce(null).mockResolvedValueOnce({
      user_id: 1,
      school_id: '20990001',
      password_hash: '$2b$10$storedhash',
    });
    password.matches.mockResolvedValue(false);

    let unknownErr;
    let wrongPassErr;
    try {
      await authService.login({ school_id: '2098-9999', password: 'WrongPassword1' });
    } catch (err) {
      unknownErr = err;
    }
    try {
      await authService.login({ school_id: '20990001', password: 'WrongPassword1' });
    } catch (err) {
      wrongPassErr = err;
    }

    expect(password.matches).toHaveBeenCalledTimes(2);
    expect(unknownErr).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(wrongPassErr).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(unknownErr.code).toBe(wrongPassErr.code);
    expect(unknownErr.message).toBe(wrongPassErr.message);
  });

  test('valid login returns Bearer JWT metadata and user', async () => {
    const fakeUser = { user_id: 5, school_id: '20990005', role: 'HOST', password_hash: '$2b$10$x' };
    userRepository.findForLogin.mockResolvedValue(fakeUser);
    password.matches.mockResolvedValue(true);
    token.issue.mockReturnValue('header.payload.signature');

    const result = await authService.login({ school_id: '20990005', password: 'CardClash-2026!' });

    expect(result.token).toBe('header.payload.signature');
    expect(result.token_type).toBe('Bearer');
    expect(result.user).toBe(fakeUser);
  });

  test('admin cannot change own role (409 SELF_ROLE_CHANGE_FORBIDDEN)', async () => {
    await expect(
      userService.changeRole(7, 'PLAYER', { user_id: 7, role: 'ADMIN' })
    ).rejects.toMatchObject({ status: 409, code: 'SELF_ROLE_CHANGE_FORBIDDEN' });

    expect(userRepository.update).not.toHaveBeenCalled();
  });
});
