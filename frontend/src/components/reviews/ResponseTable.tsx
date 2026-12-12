import { Box, HStack, IconButton, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from '@chakra-ui/react';
import { SentimentBadge } from '../sentiment/SentimentBadge';
import type { ResponseListItem } from '../../services/responseService';

interface ResponseTableProps {
  items: ResponseListItem[];
  onSelect: (item: ResponseListItem) => void;
  onDelete: (item: ResponseListItem) => void;
}

export function RatingStars({ rating }: { rating: number | null }) {
  if (rating === null) return <Text color="gray.400">-</Text>;
  return (
    <HStack spacing={1}>
      <Text color="yellow.500" aria-hidden="true">
        {'★'.repeat(rating)}
        <Text as="span" color="gray.300">
          {'★'.repeat(Math.max(0, 5 - rating))}
        </Text>
      </Text>
      <Text srOnly>{rating} out of 5</Text>
    </HStack>
  );
}

export function ResponseTable({ items, onSelect, onDelete }: ResponseTableProps) {
  return (
    <TableContainer>
      <Table size="sm" variant="simple">
        <Thead>
          <Tr>
            <Th>Date</Th>
            <Th>Respondent</Th>
            <Th>Rating</Th>
            <Th>Sentiment</Th>
            <Th />
          </Tr>
        </Thead>
        <Tbody>
          {items.map((item) => (
            <Tr key={item.id} _hover={{ bg: 'blackAlpha.50' }} cursor="pointer" onClick={() => onSelect(item)}>
              <Td whiteSpace="nowrap">{new Date(item.submitted_at).toLocaleString()}</Td>
              <Td>
                <Box maxW="220px" isTruncated>
                  {item.respondent_name ?? item.respondent_email ?? 'Anonymous'}
                </Box>
              </Td>
              <Td>
                <RatingStars rating={item.overall_rating} />
              </Td>
              <Td>
                <SentimentBadge label={item.sentiment_label} />
              </Td>
              <Td isNumeric>
                <IconButton
                  aria-label="Delete response"
                  size="sm"
                  variant="ghost"
                  colorScheme="red"
                  icon={<Text as="span">✕</Text>}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
                />
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>
  );
}

export default ResponseTable;
