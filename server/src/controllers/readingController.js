import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createReading,
  deleteReading,
  getReadingById,
  getReadings,
  updateReading,
} from '../services/readingService.js';

export const create = asyncHandler(async (req, res) => {
  const reading = await createReading(req.user.id, req.validatedBody);

  res.status(201).json({
    success: true,
    message: 'Reading created successfully',
    data: reading,
  });
});

export const list = asyncHandler(async (req, res) => {
  const result = await getReadings(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const reading = await getReadingById(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    data: reading,
  });
});

export const update = asyncHandler(async (req, res) => {
  const reading = await updateReading(req.user.id, req.params.id, req.validatedBody);

  res.status(200).json({
    success: true,
    message: 'Reading updated successfully',
    data: reading,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteReading(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Reading deleted successfully',
  });
});
