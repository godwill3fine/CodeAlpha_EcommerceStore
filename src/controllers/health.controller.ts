import { NextFunction, Request, Response} from "express";
import { query } from "../config/db.js"

interface DbHealthRow {
    db_name: string;
    db_time: Date;
}

export const getHealth = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await query<DbHealthRow>(
      "SELECT current_database() AS db_name, NOW() AS db_time"
    );

    res.status(200).json({
      status: "ok",
      database: {
        connected: true,
        name: result.rows[0].db_name,
        serverTime: result.rows[0].db_time,
      },
      uptime: process.uptime(),
    });
  } catch (error) {
    next(error);
  }
};