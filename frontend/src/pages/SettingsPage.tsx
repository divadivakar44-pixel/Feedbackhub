import { useState, type FormEvent } from 'react';
import { Button, FormControl, FormLabel, Heading, Input, Switch, Text, VStack, useColorMode } from '@chakra-ui/react';
import { GlassCard } from '../components/ui/GlassCard';
import { PageWrapper } from '../components/ui/PageWrapper';
import { useAuth } from '../context/AuthContext';

const DISPLAY_NAME_KEY = 'display_name';

export default function SettingsPage() {
  const { user } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  const [displayName, setDisplayName] = useState<string>(
    () => localStorage.getItem(DISPLAY_NAME_KEY) ?? user?.full_name ?? '',
  );
  const [saved, setSaved] = useState<boolean>(false);

  const handleSave = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    localStorage.setItem(DISPLAY_NAME_KEY, displayName.trim());
    setSaved(true);
  };

  return (
    <PageWrapper>
      <VStack align="stretch" spacing={6} p={{ base: 4, md: 8 }} maxW="2xl">
        <Heading as="h1" size="lg">
          Settings
        </Heading>
        <GlassCard whileHover={undefined}>
          <VStack as="form" align="stretch" spacing={5} onSubmit={handleSave}>
            <FormControl display="flex" alignItems="center">
              <FormLabel htmlFor="color-mode" mb={0}>
                Dark mode
              </FormLabel>
              <Switch id="color-mode" isChecked={colorMode === 'dark'} onChange={toggleColorMode} />
            </FormControl>
            <FormControl>
              <FormLabel htmlFor="display-name">Display name</FormLabel>
              <Input
                id="display-name"
                value={displayName}
                maxLength={100}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setSaved(false);
                }}
              />
            </FormControl>
            <Button type="submit" colorScheme="blue" alignSelf="start">
              Save
            </Button>
            {saved ? (
              <Text role="status" color="green.700">
                Settings saved.
              </Text>
            ) : null}
          </VStack>
        </GlassCard>
      </VStack>
    </PageWrapper>
  );
}
