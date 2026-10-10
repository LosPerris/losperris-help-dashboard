export const SNOWFLAKE = /^\d{17,20}$/;

export function isSnowflake(value: string) {
  return SNOWFLAKE.test(value);
}
