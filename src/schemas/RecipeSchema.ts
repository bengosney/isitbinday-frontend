import * as Yup from 'yup';

export const RecipeSchema = Yup.object().shape({
  name: Yup.string().trim().max(255, 'Too long').required('Required').ensure(),
  time: Yup.string()
    .trim()
    .transform((value) => value || '00:00:00')
    .default('00:00:00')
    .matches(/^(?:\d+ )?\d{1,2}:[0-5]\d:[0-5]\d(?:\.\d{1,6})?$/, 'Use HH:MM:SS'),
  description: Yup.string().max(512, 'Too long').ensure(),
  link: Yup.string().trim().url('Enter a valid URL').max(200, 'Too long').ensure(),
  ingredients: Yup.array()
    .of(
      Yup.object().shape({
        name: Yup.string().trim().max(255, 'Too long').required('Required').ensure(),
        quantity: Yup.number().moreThan(0, 'Must be positive').required('Required'),
        unit_name: Yup.string()
          .trim()
          .max(127, 'Too long')
          .transform((value) => value || 'of')
          .default('of'),
      })
    )
    .default([]),
  steps: Yup.array()
    .of(Yup.object({ description: Yup.string().trim().max(512, 'Too long').required('Required') }))
    .default([]),
});

export type RecipeValues = Yup.InferType<typeof RecipeSchema>;
