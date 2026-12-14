
import type { ErrorRequestHandler } from "express";
import multer from "multer";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  if (error instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File size exceeds the 10 MB limit."
          : error.message,
    });
    return;
  }

  if (error.message === "Only PDF files are allowed.") {
    res.status(400).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
};
