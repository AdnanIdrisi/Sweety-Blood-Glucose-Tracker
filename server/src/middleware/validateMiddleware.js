import ApiError from '../utils/ApiError.js';

export function validate(validatorFn) {
  return (req, _res, next) => {
    const { errors, value } = validatorFn(req.body);
    if (errors.length > 0) {
      return next(new ApiError(400, 'Validation failed', errors));
    }
    req.validatedBody = value;
    next();
  };
}
