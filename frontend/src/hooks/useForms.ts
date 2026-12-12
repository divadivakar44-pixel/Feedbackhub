import { useCallback, useEffect, useState } from 'react';
import { formService, getErrorMessage, type FormListItem } from '../services/formService';
import type { Form } from '../types';

interface UseFormsResult {
  forms: FormListItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  toggleActive: (id: number, isActive: boolean) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export function useForms(): UseFormsResult {
  const [forms, setForms] = useState<FormListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      setForms(await formService.list());
      setError(null);
    } catch (e: unknown) {
      setError(getErrorMessage(e, 'Failed to load forms'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggleActive = useCallback(async (id: number, isActive: boolean): Promise<void> => {
    const updated = await formService.setStatus(id, isActive);
    setForms((prev) => prev.map((f) => (f.id === id ? { ...f, is_active: updated.is_active } : f)));
  }, []);

  const remove = useCallback(async (id: number): Promise<void> => {
    await formService.remove(id);
    setForms((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return { forms, loading, error, refresh, toggleActive, remove };
}

interface UseFormResult {
  form: Form | null;
  loading: boolean;
  error: string | null;
}

export function useForm(id: number | null): UseFormResult {
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState<boolean>(id !== null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id === null) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    formService
      .get(id)
      .then((f) => {
        if (!cancelled) {
          setForm(f);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load form'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { form, loading, error };
}
