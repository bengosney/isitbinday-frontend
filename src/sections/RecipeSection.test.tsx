import apiFetch, { useApiFetch } from '../utils/apiFetch';
import { ColorModeProvider } from '../utils/colorMode';
import RecipeSection from './RecipeSection';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../utils/apiFetch', () => ({ default: vi.fn(), useApiFetch: vi.fn() }));

const recipe = {
  id: 3,
  slug: 'toast',
  name: 'Toast',
  description: 'Hot bread',
  link: '',
  time: '00:05:00',
  ingredients: [{ id: 5, name: 'Butter', quantity: '10.00', unit: 7, unit_name: 'g', position: 1 }],
  steps: [{ id: 6, description: 'Toast it.', position: 1 }],
};

beforeEach(() => {
  vi.mocked(apiFetch).mockReset().mockResolvedValue(recipe);
  vi.mocked(useApiFetch).mockImplementation((url) => {
    if (url === 'api/recipes/unit/') return { results: [{ id: 7, name: 'g' }] };
    if (url === 'api/recipes/recipe/') return { results: [recipe] };
    return recipe;
  });
});

const openRecipes = (path = '') =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter initialEntries={['/iibd/recipes' + path]}>
          <Routes>
            <Route path="/iibd/recipes/*" element={<RecipeSection />} />
          </Routes>
        </MemoryRouter>
      </ColorModeProvider>
    </ChakraProvider>
  );

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

test('a manual recipe saves ingredients by unit name and steps in display order', async () => {
  openRecipes();
  await click('Add recipe');
  const name = 'Toast with brown butter and homemade jam';
  fill('Name', name);
  fill('Description', 'Hot bread');
  fill('Time to cook', '00:05:00');
  await click('Add ingredient');
  fill('Ingredient 1', 'Butter');
  fill('Quantity', '10.5');
  fill('Unit', 'g');
  await click('Add step');
  fill('Step 1', 'Toast it.');
  await click('Add step');
  fill('Step 2', 'Butter it.');
  await click('Save recipe');

  await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
  expect(apiFetch).toHaveBeenCalledWith(
    'api/recipes/recipe/',
    {
      name,
      description: 'Hot bread',
      link: '',
      time: '00:05:00',
      ingredients: [{ name: 'Butter', quantity: 10.5, unit_name: 'g' }],
      steps: [{ description: 'Toast it.' }, { description: 'Butter it.' }],
    },
    'POST',
    expect.any(Number)
  );
  expect(await screen.findByText('Recipes')).toBeInTheDocument();
});

test('an edit sends only changed fields and an emptied list clears it', async () => {
  openRecipes('/toast');
  await click('Edit recipe');
  expect(await screen.findByLabelText('Unit')).toHaveValue('g');
  expect(screen.getByLabelText('Step 1')).toHaveValue('Toast it.');
  fill('Name', 'Brown toast');
  await click('Remove step 1');
  await click('Save recipe');
  await waitFor(() =>
    expect(apiFetch).toHaveBeenCalledWith(
      'api/recipes/recipe/toast/',
      { name: 'Brown toast', steps: [] },
      'PATCH',
      expect.any(Number)
    )
  );
});

test('a failed save keeps the draft for correction', async () => {
  vi.mocked(apiFetch).mockRejectedValueOnce(new Error('Error: 400'));
  openRecipes('/add');
  fill('Name', 'Toast');
  await click('Save recipe');
  expect(await screen.findByRole('alert')).toHaveTextContent(/name/i);
  expect(screen.getByLabelText('Name')).toHaveValue('Toast');
  fill('Name', 'New toast');
  await click('Save recipe');
  expect(await screen.findByText('Recipes')).toBeInTheDocument();
  expect(apiFetch).toHaveBeenCalledTimes(2);
});

test('replacing ingredients sends just the editable values, including new and default units', async () => {
  openRecipes('/toast/edit');
  await screen.findByLabelText('Unit');
  fill('Unit', 'pinch');
  await click('Add ingredient');
  fill('Ingredient 2', 'Bread');
  fireEvent.change(screen.getAllByLabelText('Quantity')[1], { target: { value: '2' } });
  await click('Save recipe');
  await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(3));
  expect(vi.mocked(apiFetch).mock.calls[2][1]).toEqual({
    ingredients: [
      { name: 'Butter', quantity: 10, unit_name: 'pinch' },
      { name: 'Bread', quantity: 2, unit_name: 'of' },
    ],
  });
});

test('invalid cooking times stay in the form and cancel does not submit', async () => {
  openRecipes('/add');
  fill('Name', 'Toast');
  fill('Time to cook', '5 minutes');
  await click('Save recipe');
  expect(await screen.findByText(/Time to cook/, { selector: 'label' })).toHaveTextContent('Use HH:MM:SS');
  await click('Cancel');
  expect(await screen.findByText('Recipes')).toBeInTheDocument();
  expect(apiFetch).not.toHaveBeenCalled();
});

test('editing an ingredient keeps rows added since the cached read', async () => {
  vi.mocked(apiFetch).mockResolvedValue({
    ...recipe,
    ingredients: [...recipe.ingredients, { name: 'Bread', quantity: '2.00', unit_name: 'slices' }],
  });
  openRecipes('/toast/edit');
  expect(await screen.findByLabelText('Ingredient 2')).toHaveValue('Bread');
  fireEvent.change(screen.getAllByLabelText('Quantity')[0], { target: { value: '12' } });
  await click('Save recipe');
  await waitFor(() =>
    expect(apiFetch).toHaveBeenCalledWith(
      'api/recipes/recipe/toast/',
      {
        ingredients: [
          { name: 'Butter', quantity: 12, unit_name: 'g' },
          { name: 'Bread', quantity: 2, unit_name: 'slices' },
        ],
      },
      'PATCH',
      expect.any(Number)
    )
  );
});

test('a failed read can be retried without editing a cached copy', async () => {
  vi.mocked(apiFetch).mockRejectedValueOnce(new Error('offline'));
  openRecipes('/toast/edit');
  expect(await screen.findByRole('alert')).toHaveTextContent(/load/i);
  expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  await click('Retry');
  expect(await screen.findByLabelText('Name')).toHaveValue('Toast');
});

test('fields are disabled while a save is pending', async () => {
  let finish!: () => void;
  vi.mocked(apiFetch).mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
  openRecipes('/add');
  fill('Name', 'Toast');
  await click('Save recipe');
  await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
  expect(screen.getByLabelText('Name')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Add ingredient' })).toBeDisabled();
  finish();
  expect(await screen.findByText('Recipes')).toBeInTheDocument();
});

test('a changed list on the server blocks its replacement without losing the draft', async () => {
  vi.mocked(apiFetch)
    .mockResolvedValueOnce(recipe)
    .mockResolvedValueOnce({
      ...recipe,
      steps: [...recipe.steps, { description: 'Serve hot.' }],
    });
  openRecipes('/toast/edit');
  await screen.findByLabelText('Step 1');
  fill('Step 1', 'Grill it.');
  await click('Save recipe');
  expect(await screen.findByRole('alert')).toHaveTextContent(/changed/i);
  expect(screen.getByLabelText('Step 1')).toHaveValue('Grill it.');
  expect(vi.mocked(apiFetch).mock.calls.some(([, body]) => body)).toBe(false);
});

test('a lost create response leaves the outcome uncertain and keeps the draft', async () => {
  vi.mocked(apiFetch).mockRejectedValueOnce(new TypeError('Failed to fetch'));
  openRecipes('/add');
  fill('Name', 'Toast');
  await click('Save recipe');
  expect(await screen.findByRole('alert')).toHaveTextContent(/check your recipes before/i);
  expect(screen.getByLabelText('Name')).toHaveValue('Toast');
  expect(apiFetch).toHaveBeenCalledTimes(1);
});

test('a failed list check sends no changes and leaves the form editable', async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce(recipe).mockRejectedValueOnce(new Error('Error: 503'));
  openRecipes('/toast/edit');
  await screen.findByLabelText('Step 1');
  await click('Remove step 1');
  await click('Save recipe');
  expect(await screen.findByRole('alert')).toHaveTextContent(/check for changes.*503/i);
  expect(screen.getByLabelText('Name')).toBeEnabled();
  expect(vi.mocked(apiFetch).mock.calls.map(([, , method]) => method)).toEqual(['GET', 'GET']);
});

test('zero and negative ingredient quantities block saving', async () => {
  openRecipes('/add');
  fill('Name', 'Toast');
  await click('Add ingredient');
  fill('Ingredient 1', 'Bread');
  await click('Add ingredient');
  fill('Ingredient 2', 'Butter');
  const [bread, butter] = screen.getAllByLabelText('Quantity');
  fireEvent.change(bread, { target: { value: '0' } });
  fireEvent.change(butter, { target: { value: '-1' } });
  await click('Save recipe');
  expect(await screen.findAllByText(/Must be positive/)).toHaveLength(2);
  expect(apiFetch).not.toHaveBeenCalled();
});

test('recipe details show unit names and fall back to legacy quantity units', () => {
  vi.mocked(useApiFetch).mockReturnValue({
    ...recipe,
    ingredients: [...recipe.ingredients, { id: 8, name: 'Milk', quantity: '25.00', quantity_unit: 'ml' }],
  });
  openRecipes('/toast');
  expect(screen.getByText('10 g')).toBeInTheDocument();
  expect(screen.getByText('25 ml')).toBeInTheDocument();
});
