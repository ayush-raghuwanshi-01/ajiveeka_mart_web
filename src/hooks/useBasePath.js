import { BASE_PATH } from "../utils/constants";

/**
 * Returns a function that prepends BASE_PATH to any route.
 * Usage:
 *   const url = useBasePath();
 *   <a href={url("/cart")}>Cart</a>
 *   <Button href={url("/login")}>Login</Button>
 */
export function useBasePath() {
  return (path) => `${BASE_PATH}${path}`;
}
