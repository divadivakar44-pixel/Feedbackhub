import { useState } from 'react';
import { Button, useToast } from '@chakra-ui/react';

interface CopyLinkButtonProps {
  url: string;
}

export function CopyLinkButton({ url }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const toast = useToast();

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Could not copy link', status: 'error', duration: 3000 });
    }
  };

  return (
    <Button onClick={() => void handleCopy()} colorScheme="brand" variant="outline" rounded="full">
      {copied ? 'Copied!' : 'Copy link'}
    </Button>
  );
}
