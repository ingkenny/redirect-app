import { incidentInputSchema, type IncidentCategory, type IncidentInput, type Point, type UploadFile } from '@redirect/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { colors, spacing, typography } from '@/theme';
import { CategoryPicker } from './CategoryPicker';
import { LocationPicker } from './LocationPicker';
import { PhotoPicker } from './PhotoPicker';

type Photo = UploadFile & { uri: string };
type Errors = { category?: string; description?: string };
type Props = {
  submitting: boolean;
  submitError: string | null;
  onSubmit: (input: IncidentInput, photo: Photo | null) => void;
};

/** Category, description, optional photo and map location, validated with the shared zod schema. */
export function IncidentForm({ submitting, submitError, onSubmit }: Props) {
  const [category, setCategory] = useState<IncidentCategory | null>(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [location, setLocation] = useState<Point | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const parsed = incidentInputSchema.safeParse({
      category: category ?? undefined,
      description,
      x: location?.x ?? null,
      y: location?.y ?? null,
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'category') next.category = 'Pick a category';
        if (field === 'description') next.description = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSubmit(parsed.data, photo);
  };

  return (
    <View style={styles.form}>
      <CategoryPicker
        value={category}
        onChange={(c) => {
          setCategory(c);
          setErrors((e) => ({ ...e, category: undefined }));
        }}
        error={errors.category}
      />
      <TextField
        label="What happened?"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Person fainted near the bar, conscious, needs a medic"
        multiline
        numberOfLines={4}
        maxLength={1000}
        error={errors.description}
      />
      <PhotoPicker value={photo} onChange={setPhoto} />
      <LocationPicker value={location} onChange={setLocation} />
      {submitError ? <Text style={[typography.body, styles.error]}>{submitError}</Text> : null}
      <Button title="Send report" variant="danger" size="lg" fullWidth loading={submitting} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  error: { color: colors.critical },
});
