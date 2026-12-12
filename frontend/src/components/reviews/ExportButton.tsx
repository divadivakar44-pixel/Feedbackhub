import { useState } from 'react';
import { Button, useToast } from '@chakra-ui/react';
import { exportResponsesCsv, type ResponseFilterValues } from '../../services/responseService';

interface ExportButtonProps {
  formId: number;
  filters: ResponseFilterValues;
}

export function ExportButton({ formId, filters }: ExportButtonProps) {
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleClick = async (): Promise<void> => {
    setLoading(true);
    try {
      await exportResponsesCsv(formId, filters);
    } catch {
      toast({ title: 'Export failed', status: 'error', duration: 4000, isClosable: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleClick} isLoading={loading} loadingText="Exporting" variant="outline" colorScheme="purple" rounded="full">
      Export CSV
    </Button>
  );
}

export default ExportButton;
