/**
 * Centralized app constants.
 * Import BASE_PATH from here instead of writing process.env.REACT_APP_BASE_PATH everywhere.
 *
 * Local (.env):       REACT_APP_BASE_PATH=        → BASE_PATH = ""
 * Staging/Production: REACT_APP_BASE_PATH=/aajiveekamart → BASE_PATH = "/aajiveekamart"
 */

export const BASE_PATH = process.env.REACT_APP_BASE_PATH || "";
export const API_URL = process.env.REACT_APP_API_URL || "";
export const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || "";
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "";
