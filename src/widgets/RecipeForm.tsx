import { RecipeSchema, type RecipeValues } from '../schemas/RecipeSchema';
import { Form } from '../utils/Form';
import apiFetch, { useApiFetch } from '../utils/apiFetch';
import ErrorMessage from './ErrorMessage';
import Loader from './Loader';
import { Button, Flex, Grid, Heading, Spacer } from '@chakra-ui/react';
import { FieldArray, useFormikContext } from 'formik';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const RecipeFields = ({ onCancel }: { onCancel: () => void }) => {
  const { values, isSubmitting, status } = useFormikContext<RecipeValues>();
  const units = useApiFetch('api/recipes/unit/') as { results: { name: string }[] } | null;

  return (
    <fieldset disabled={isSubmitting} style={{ display: 'contents' }}>
      <ErrorMessage message={status} role="alert" />
      <Form.Input name="name" />
      <Form.TextArea name="description" />
      <Form.Input name="time" label="Time to cook" placeholder="HH:MM:SS" />
      <Form.Input name="link" label="Original URL" type="url" />

      <Heading size="md">Ingredients</Heading>
      <datalist id="recipe-units">
        {units?.results.map(({ name }) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <FieldArray name="ingredients">
        {({ remove, push }) => (
          <>
            {values.ingredients.map((_, index) => (
              <Grid key={index} templateColumns={{ base: '1fr 1fr', md: '2fr 1fr 1fr auto' }} gap={2} alignItems="end">
                <Form.Input name={`ingredients.${index}.name`} label={`Ingredient ${index + 1}`} />
                <Form.Input name={`ingredients.${index}.quantity`} label="Quantity" type="number" step="any" />
                <Form.Input name={`ingredients.${index}.unit_name`} label="Unit" list="recipe-units" placeholder="of" />
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Remove ingredient ${index + 1}`}
                  onClick={() => remove(index)}
                >
                  Remove
                </Button>
              </Grid>
            ))}
            <Button
              type="button"
              variant="plain"
              disabled={values.ingredients.length >= 200}
              onClick={() => push({ name: '', quantity: '', unit_name: '' })}
            >
              Add ingredient
            </Button>
          </>
        )}
      </FieldArray>

      <Heading size="md">Instructions</Heading>
      <FieldArray name="steps">
        {({ remove, push }) => (
          <>
            {values.steps.map((_, index) => (
              <Grid key={index} templateColumns="1fr auto" gap={2} alignItems="end">
                <Form.TextArea name={`steps.${index}.description`} label={`Step ${index + 1}`} />
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Remove step ${index + 1}`}
                  onClick={() => remove(index)}
                >
                  Remove
                </Button>
              </Grid>
            ))}
            <Button
              type="button"
              variant="plain"
              disabled={values.steps.length >= 200}
              onClick={() => push({ description: '' })}
            >
              Add step
            </Button>
          </>
        )}
      </FieldArray>
      <Flex gap={2}>
        <Spacer />
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" colorPalette="brand" disabled={isSubmitting}>
          Save recipe
        </Button>
      </Flex>
    </fieldset>
  );
};

const recipeTimeout = 30_000;
const recipeUrl = (slug: string) => `api/recipes/recipe/${slug}/`;
const readRecipe = async (slug: string) => {
  const data = await apiFetch(recipeUrl(slug), null, 'GET', recipeTimeout);
  if (data?.slug !== slug || data.id == null || !Array.isArray(data.ingredients) || !Array.isArray(data.steps)) {
    throw new Error('Incomplete recipe');
  }
  return { id: data.id, slug, values: RecipeSchema.cast(data, { stripUnknown: true }) };
};

type RecipeDetails = Awaited<ReturnType<typeof readRecipe>>;

const failureDetail = (error: unknown) => {
  if (!(error instanceof Error)) return '';
  const status = /^Error: (\d{3})$/.exec(error.message)?.[1];
  if (status) return ` (HTTP ${status})`;
  return error.message === 'Request timed out' ? ' (request timed out)' : '';
};

const RecipeEditor = ({ details }: { details?: RecipeDetails }) => {
  const navigate = useNavigate();
  const [initialValues] = useState(() => details?.values ?? RecipeSchema.cast({}));
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  return (
    <>
      <Heading my={3}>{details ? 'Edit recipe' : 'Add recipe'}</Heading>
      <Form<RecipeValues>
        initialValues={initialValues}
        validationSchema={RecipeSchema}
        onSubmit={async (values, { setStatus }) => {
          setStatus(undefined);
          const recipe = RecipeSchema.cast(values, { stripUnknown: true });
          let checkingLists = false;
          try {
            if (details) {
              // The API replaces a whole list when present. Leave untouched lists and fields alone.
              const changed = Object.fromEntries(
                Object.entries(recipe).filter(
                  ([key, value]) => JSON.stringify(value) !== JSON.stringify(initialValues[key as keyof RecipeValues])
                )
              );
              const lists = (['ingredients', 'steps'] as const).filter((key) => key in changed);
              if (lists.length) {
                // The server replaces lists without a version check. Catch changes made while editing.
                checkingLists = true;
                const latest = await readRecipe(details.slug);
                if (!mounted.current) return;
                if (
                  latest.id !== details.id ||
                  lists.some((key) => JSON.stringify(latest.values[key]) !== JSON.stringify(initialValues[key]))
                ) {
                  setStatus(
                    'This recipe changed while you were editing. Copy your changes and reopen it before saving.'
                  );
                  return;
                }
                checkingLists = false;
              }
              if (Object.keys(changed).length) await apiFetch(recipeUrl(details.slug), changed, 'PATCH', recipeTimeout);
            } else {
              await apiFetch('api/recipes/recipe/', recipe, 'POST', recipeTimeout);
            }
            if (mounted.current) navigate('/iibd/recipes', { replace: true });
          } catch (error) {
            if (!mounted.current) return;
            if (checkingLists) {
              setStatus(`Could not check for changes${failureDetail(error)}. No changes were sent. Please try again.`);
            } else if (error instanceof Error && error.message === 'Error: 400') {
              setStatus('Could not save the recipe. Check the details and make sure the name is unique.');
            } else {
              setStatus(
                `Could not confirm the save${failureDetail(error)}. Check your recipes before submitting again.`
              );
            }
          }
        }}
      >
        <RecipeFields
          onCancel={() => navigate(details ? `/iibd/recipes/${details.slug}` : '/iibd/recipes', { replace: true })}
        />
      </Form>
    </>
  );
};

const EditRecipe = ({ slug }: { slug: string }) => {
  const [details, setDetails] = useState<RecipeDetails | null>(null);
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // A cached draft could overwrite newer ingredients or steps when a list is replaced.
    let active = true;
    readRecipe(slug)
      .then((data) => {
        if (active) setDetails(data);
      })
      .catch((error) => {
        if (active) setFailure(`Could not load the recipe${failureDetail(error)}.`);
      });
    return () => {
      active = false;
    };
  }, [slug, attempt]);

  if (failure) {
    return (
      <>
        <ErrorMessage role="alert" message={failure} />
        <Button
          onClick={() => {
            setFailure('');
            setAttempt((value) => value + 1);
          }}
        >
          Retry
        </Button>
      </>
    );
  }
  return details ? <RecipeEditor details={details} /> : <Loader />;
};

const RecipeForm = () => {
  const { slug } = useParams();
  return slug ? <EditRecipe key={slug} slug={slug} /> : <RecipeEditor />;
};

export default RecipeForm;
