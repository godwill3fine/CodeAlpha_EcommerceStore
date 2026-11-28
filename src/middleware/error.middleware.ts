import { Request, Response,NextFunction } from "express";

export class AppError extends Error {
    public statusCode: number;
    public code: string;
    public details?: Record<string, string>;

    constructor(
        statusCode: number,
        code: string,
        message: string,
        details?: Record<string, string>
    ) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
                ...(err.details && { details: err.details }),
            },
        });
    } else if(err instanceof SyntaxError && "status" in err && err.status === 400){
        res.status(400).json({
            error: { code: "INVALID_JSON", message: "Request body must be valid JSON." },
        });
    } else {
        console.error(err);
        res.status(500).json({
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "An unexpected error occurred.",
            },
        });
    }
};
