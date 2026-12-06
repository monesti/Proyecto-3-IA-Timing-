type AuthErrorShape = {
  name: string;
  status?: number;
};

export function isUnauthenticatedAuthError(error: AuthErrorShape) {
  return (
    error.status === 401 ||
    error.name === "AuthSessionMissingError" ||
    error.name === "AuthInvalidJwtError"
  );
}
