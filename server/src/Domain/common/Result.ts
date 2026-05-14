export type Result<T, E> =
  | {
      isSuccess: true;
      value: T;
    }
  | {
      isSuccess: false;
      error: E;
    };

export const Result = {
  ok<T>(value: T): Result<T, never> {
    return {
      isSuccess: true,
      value,
    };
  },

  fail<E>(error: E): Result<never, E> {
    return {
      isSuccess: false,
      error,
    };
  },
};
