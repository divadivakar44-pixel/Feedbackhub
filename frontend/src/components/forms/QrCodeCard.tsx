import { useEffect, useState } from 'react';
import { Button, Image, Spinner, Text, VStack } from '@chakra-ui/react';
import { formService, getErrorMessage } from '../../services/formService';

interface QrCodeCardProps {
  formId: number;
  slug: string;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function QrCodeCard({ formId, slug }: QrCodeCardProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    formService
      .getQr(formId, 'png')
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load QR code'));
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [formId]);

  const download = async (): Promise<void> => {
    try {
      saveBlob(await formService.getQr(formId, 'png'), `${slug}-qr.png`);
    } catch (e: unknown) {
      setError(getErrorMessage(e, 'Failed to download QR code'));
    }
  };

  return (
    <VStack spacing={4}>
      {error && <Text color="red.500">{error}</Text>}
      {!src && !error && <Spinner color="brand.500" />}
      {src && <Image src={src} alt="QR code for your feedback form" boxSize="240px" bg="white" p={3} rounded="xl" />}
      <Button onClick={() => void download()} isDisabled={!src} colorScheme="brand" rounded="full">
        Download QR code
      </Button>
    </VStack>
  );
}
