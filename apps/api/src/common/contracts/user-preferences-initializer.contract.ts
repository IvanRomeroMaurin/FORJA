export const USER_PREFERENCES_INITIALIZER_CONTRACT = Symbol(
  'USER_PREFERENCES_INITIALIZER_CONTRACT',
);

export interface IUserPreferencesInitializerContract {
  initializeForUser(userId: string): Promise<void>;
}
