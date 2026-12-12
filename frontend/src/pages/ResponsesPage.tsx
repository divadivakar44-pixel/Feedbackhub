import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Alert,
  AlertIcon,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  Spinner,
  Stack,
  Tag,
  Text,
  Wrap,
  WrapItem,
  useToast,
} from '@chakra-ui/react';
import { useRef } from 'react';
import { PageWrapper } from '../components/ui/PageWrapper';
import { GlassCard } from '../components/ui/GlassCard';
import { FilterBar } from '../components/reviews/FilterBar';
import { ExportButton } from '../components/reviews/ExportButton';
import { RatingStars, ResponseTable } from '../components/reviews/ResponseTable';
import { SentimentBadge } from '../components/sentiment/SentimentBadge';
import { ThemesCard } from '../components/sentiment/ThemesCard';
import {
  analyzeResponse,
  deleteResponse,
  EMPTY_FILTERS,
  getResponse,
  listResponses,
  type AnswerRead,
  type ResponseDetail,
  type ResponseFilterValues,
  type ResponseListItem,
  type ResponsePage,
} from '../services/responseService';

const PAGE_SIZE = 20;

function formatAnswer(a: AnswerRead): string {
  const v = a.value;
  if (v === null || v === undefined || v === '') return '(no answer)';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.join(', ');
  if (a.question_type === 'rating') return `${String(v)} / 5`;
  return String(v);
}

export default function ResponsesPage() {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);
  const toast = useToast();

  const [filters, setFilters] = useState<ResponseFilterValues>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ResponsePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [detail, setDetail] = useState<ResponseDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const [toDelete, setToDelete] = useState<ResponseListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (): Promise<void> => {
    if (!Number.isFinite(formId)) return;
    setLoading(true);
    setError(false);
    try {
      setData(await listResponses(formId, filters, page, PAGE_SIZE));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [formId, filters, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleFilters = (next: ResponseFilterValues): void => {
    setFilters(next);
    setPage(1);
  };

  const openDetail = async (item: ResponseListItem): Promise<void> => {
    setDetail(null);
    setDetailLoading(true);
    try {
      setDetail(await getResponse(item.id));
    } catch {
      toast({ title: 'Could not load response', status: 'error', duration: 4000 });
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = (): void => {
    setDetail(null);
    setDetailLoading(false);
  };

  const handleAnalyze = async (): Promise<void> => {
    if (!detail) return;
    setAnalyzing(true);
    try {
      const r = await analyzeResponse(detail.id);
      setDetail({
        ...detail,
        sentiment_label: r.sentiment_label,
        sentiment_score: r.sentiment_score,
        sentiment_summary: r.sentiment_summary,
        sentiment_keywords: r.sentiment_keywords,
      });
      void load();
    } catch {
      toast({ title: 'Analysis failed, try again later', status: 'error', duration: 4000 });
    } finally {
      setAnalyzing(false);
    }
  };

  const confirmDelete = async (): Promise<void> => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteResponse(toDelete.id);
      if (detail?.id === toDelete.id) closeDetail();
      setToDelete(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else void load();
    } catch {
      toast({ title: 'Delete failed', status: 'error', duration: 4000 });
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <PageWrapper>
      <Stack spacing={6} p={{ base: 4, md: 8 }}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
          <Heading size="lg">Responses{data ? ` (${data.total})` : ''}</Heading>
          <ExportButton formId={formId} filters={filters} />
        </Flex>

        <ThemesCard formId={formId} />

        <GlassCard whileHover={{}}>
          <Stack spacing={5}>
            <FilterBar value={filters} onChange={handleFilters} />

            {loading && (
              <Flex justify="center" py={10}>
                <Spinner color="brand.500" />
              </Flex>
            )}

            {!loading && error && (
              <Alert status="error" rounded="xl">
                <AlertIcon />
                Could not load responses.
                <Button ml={3} size="sm" onClick={() => void load()}>
                  Retry
                </Button>
              </Alert>
            )}

            {!loading && !error && data && data.items.length === 0 && (
              <Text textAlign="center" color="gray.500" py={10}>
                No responses match your filters yet.
              </Text>
            )}

            {!loading && !error && data && data.items.length > 0 && (
              <ResponseTable items={data.items} onSelect={(i) => void openDetail(i)} onDelete={setToDelete} />
            )}

            {data && totalPages > 1 && (
              <HStack justify="center" spacing={4}>
                <Button size="sm" onClick={() => setPage(page - 1)} isDisabled={page <= 1 || loading}>
                  Previous
                </Button>
                <Text fontSize="sm">
                  Page {page} of {totalPages}
                </Text>
                <Button size="sm" onClick={() => setPage(page + 1)} isDisabled={page >= totalPages || loading}>
                  Next
                </Button>
              </HStack>
            )}
          </Stack>
        </GlassCard>
      </Stack>

      <Drawer isOpen={detailLoading || detail !== null} placement="right" onClose={closeDetail} size="md">
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton />
          <DrawerHeader>Response detail</DrawerHeader>
          <DrawerBody>
            {detailLoading && (
              <Flex justify="center" py={10}>
                <Spinner color="brand.500" />
              </Flex>
            )}
            {detail && (
              <Stack spacing={5} pb={6}>
                <Box>
                  <Text fontWeight="semibold">{detail.respondent_name ?? 'Anonymous'}</Text>
                  {detail.respondent_email && (
                    <Text fontSize="sm" color="gray.600">
                      {detail.respondent_email}
                    </Text>
                  )}
                  <Text fontSize="sm" color="gray.500">
                    {new Date(detail.submitted_at).toLocaleString()}
                  </Text>
                </Box>

                <HStack spacing={4}>
                  <RatingStars rating={detail.overall_rating} />
                  <SentimentBadge label={detail.sentiment_label} />
                </HStack>

                <Box p={3} rounded="xl" bg="blackAlpha.50">
                  <Text fontSize="sm" fontWeight="semibold" mb={1}>
                    AI summary
                  </Text>
                  <Text fontSize="sm">{detail.sentiment_summary ?? 'Not analyzed yet.'}</Text>
                  {detail.sentiment_keywords && detail.sentiment_keywords.length > 0 && (
                    <Wrap mt={2}>
                      {detail.sentiment_keywords.map((k) => (
                        <WrapItem key={k}>
                          <Tag size="sm" colorScheme="purple" rounded="full">
                            {k}
                          </Tag>
                        </WrapItem>
                      ))}
                    </Wrap>
                  )}
                  <Button mt={3} size="sm" variant="outline" onClick={() => void handleAnalyze()} isLoading={analyzing}>
                    {detail.sentiment_label ? 'Re-analyze' : 'Analyze'}
                  </Button>
                </Box>

                {detail.answers.map((a) => (
                  <Box key={a.question_id}>
                    <Text fontSize="sm" color="gray.500">
                      {a.question_text}
                    </Text>
                    <Text whiteSpace="pre-wrap">{formatAnswer(a)}</Text>
                  </Box>
                ))}

                <Button colorScheme="red" variant="outline" onClick={() => setToDelete(detail)}>
                  Delete response
                </Button>
              </Stack>
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <AlertDialog isOpen={toDelete !== null} leastDestructiveRef={cancelRef} onClose={() => setToDelete(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>Delete response</AlertDialogHeader>
            <AlertDialogBody>This permanently deletes the response. This cannot be undone.</AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={() => setToDelete(null)}>
                Cancel
              </Button>
              <Button colorScheme="red" ml={3} onClick={() => void confirmDelete()} isLoading={deleting}>
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </PageWrapper>
  );
}
