export type LogDetail = Error | object | string | number | boolean;

export interface ILoggerService {
  info(context: string, message: string): void;
  warn(context: string, message: string): void;
  error(context: string, message: string, err?: LogDetail): void;
  debug(context: string, message: string): void;
}
