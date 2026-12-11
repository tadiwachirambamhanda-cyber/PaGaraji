import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ArrowLeftIcon, ChatIcon, SendIcon, StarIcon } from '@/components/icons';
import { LiveLocationPanel } from '@/components/live-location-panel';
import { RatePersonSheet } from '@/components/rate-person-sheet';
import { RowListSkeleton } from '@/components/skeleton';
import { showAlert } from '@/lib/alert';
import { success, tapLight } from '@/lib/haptics';
import { fetchConversationContactPhone, markConversationRead, sendChatMessage, useThreadMessages } from '@/lib/messages';
import { useReducedMotion } from '@/lib/reduced-motion';
import { fetchMyReview, submitReview, type SellerReview } from '@/lib/reviews';
import { useSession } from '@/store/auth';
import { refreshConversations, useConversation } from '@/store/conversations';
import { initialsOf } from '@/store/profile';
import { Fonts, Shadows, Spacing, Type, useColors, type ColorPalette } from '@/theme';

/** "Today", "Yesterday", or a short date, for the label above each day's first message. */
function dayLabel(time: string | number): string {
  const day = new Date(time);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return 'Today';
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return day.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function ChatThreadScreen() {
  const Colors = useColors();
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const { id, draft: initialDraft } = useLocalSearchParams<{ id: string; draft?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const conversation = useConversation(id);
  const { messages, loading: messagesLoading } = useThreadMessages(id);
  const [draft, setDraft] = useState(initialDraft ?? '');
  const [sending, setSending] = useState(false);
  const [checkedConversation, setCheckedConversation] = useState(false);
  // undefined: not checked yet. null: checked, no review exists yet.
  const [myReview, setMyReview] = useState<SellerReview | null | undefined>(undefined);
  const [rateSheetOpen, setRateSheetOpen] = useState(false);
  // A listing-based thread already carries the seller's number on the listing itself
  // (public by design, copied there at posting time); a request-based deal has no such
  // column anywhere, so it falls back to the participant-scoped RPC for the same number.
  const [fetchedPhone, setFetchedPhone] = useState('');
  const listRef = useRef<FlatList>(null);
  const messageCount = messages.length;

  useEffect(() => {
    if (id) markConversationRead(id);
  }, [id, messageCount]);

  useEffect(() => {
    if (!conversation || conversation.listingSellerPhone !== '') return;
    fetchConversationContactPhone(conversation.id).then(setFetchedPhone);
  }, [conversation]);

  // Either side of a thread can now rate the other.
  useEffect(() => {
    if (id) fetchMyReview(id).then(setMyReview);
  }, [id]);

  // The cached list might not have this thread yet (e.g. a fresh app start) — check the server
  // directly once rather than flashing "not found" while that first fetch is still in flight.
  useEffect(() => {
    if (conversation || checkedConversation) return;
    refreshConversations().then(() => setCheckedConversation(true));
  }, [conversation, checkedConversation]);

  if (!conversation) {
    return (
      <View style={[styles.screen, styles.center]}>
        {checkedConversation && <Text style={styles.notFound}>Conversation not found.</Text>}
      </View>
    );
  }

  const contactPhone = conversation.listingSellerPhone || fetchedPhone;

  const send = async () => {
    const body = draft.trim();
    if (body === '' || sending) return;
    tapLight();
    setDraft('');
    setSending(true);
    const problem = await sendChatMessage(conversation.id, body);
    setSending(false);
    if (problem) {
      setDraft(body); // give it back so nothing typed is lost
      return;
    }
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: !reduceMotion }));
  };

  const openWhatsApp = () => {
    Linking.openURL(`https://wa.me/${contactPhone}`);
  };

  const rateOtherPerson = async (rating: number, comment: string) => {
    const problem = await submitReview(conversation.id, conversation.otherUserId, rating, comment);
    if (problem) {
      showAlert('Couldn’t submit your rating', problem);
      return problem;
    }
    setMyReview({ rating, comment });
    success();
    return null;
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          accessibilityLabel="Go back"
          hitSlop={8}
          onPress={() => router.back()}>
          <ArrowLeftIcon size={20} color={Colors.ink} />
        </Pressable>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(conversation.otherName)}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName} numberOfLines={1}>
            {conversation.otherName}
          </Text>
          {conversation.listingTitle && (
            <Text style={styles.headerListing} numberOfLines={1}>
              About: {conversation.listingTitle}
            </Text>
          )}
        </View>
        {Platform.OS !== 'web' && contactPhone !== '' && (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconButton, styles.whatsappIcon, pressed && styles.iconButtonPressed]}
            accessibilityLabel="Chat on WhatsApp"
            hitSlop={8}
            onPress={openWhatsApp}>
            <ChatIcon size={20} color={Colors.accentInk} />
          </Pressable>
        )}
      </View>

      {(conversation.requestId !== null || myReview !== undefined) && (
        <View style={styles.pills}>
          {conversation.requestId !== null && (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              onPress={() => router.push(`/request/${conversation.requestId}`)}>
              <Text style={[styles.pillText, styles.pillLink]}>View request →</Text>
            </Pressable>
          )}
          {myReview === null && (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              onPress={() => setRateSheetOpen(true)}>
              <StarIcon size={15} />
              <Text style={styles.pillText}>
                {conversation.isBuyer ? `Bought something? Rate ${conversation.otherName}` : `Sold something? Rate ${conversation.otherName}`}
              </Text>
            </Pressable>
          )}
          {myReview && (
            <View style={styles.pill}>
              <StarIcon size={15} />
              <Text style={styles.pillText}>
                You rated {conversation.otherName} {myReview.rating}/5
              </Text>
            </View>
          )}
        </View>
      )}

      <LiveLocationPanel conversationId={conversation.id} myUserId={session?.user.id} otherName={conversation.otherName} />

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.messages}
        ListEmptyComponent={
          messagesLoading ? (
            <RowListSkeleton rows={3} />
          ) : (
            <EmptyState
              icon={<ChatIcon size={44} color={Colors.ink} />}
              title={`Say hello to ${conversation.otherName}`}
              text="Ask about availability, price or where to collect."
            />
          )
        }
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item, index }) => {
          const mine = item.senderId === session?.user.id;
          const day = dayLabel(item.createdAt);
          const newDay = index === 0 || dayLabel(messages[index - 1].createdAt) !== day;
          return (
            <>
              {newDay && <Text style={styles.dayLabel}>{day}</Text>}
              <View style={[styles.bubbleRow, mine ? styles.bubbleRowMe : styles.bubbleRowThem]}>
                <View style={[styles.bubble, mine ? styles.bubbleMe : styles.bubbleThem]}>
                  <Text style={[styles.bubbleText, mine && styles.bubbleTextMe]}>{item.body}</Text>
                </View>
                <Text style={styles.bubbleTime}>
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </>
          );
        }}
      />

      <View style={[styles.inputRow, { paddingBottom: insets.bottom + Spacing.sm }]}>
        <TextInput
          style={styles.input}
          placeholder="Type a message"
          placeholderTextColor={Colors.placeholder}
          value={draft}
          onChangeText={setDraft}
          multiline
        />
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.sendButton, (pressed || sending) && styles.sendButtonPressed]}
          accessibilityLabel="Send message"
          disabled={sending}
          onPress={send}>
          {sending ? <ActivityIndicator color={Colors.accentInk} size="small" /> : <SendIcon size={18} color={Colors.accentInk} />}
        </Pressable>
      </View>

      <RatePersonSheet
        visible={rateSheetOpen}
        onClose={() => setRateSheetOpen(false)}
        personName={conversation.otherName}
        onSubmit={rateOtherPerson}
      />
    </KeyboardAvoidingView>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.body,
    color: Colors.muted,
  },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  iconButtonPressed: {
    opacity: 0.7,
  },
  whatsappIcon: {
    backgroundColor: Colors.whatsapp,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.body,
    color: Colors.background,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  headerName: {
    fontFamily: Fonts.headingBold,
    fontSize: 17,
    color: Colors.ink,
  },
  headerListing: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
  },
  // "View request" and the rating, as small white buttons in one row.
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: Colors.card,
  },
  pillPressed: {
    opacity: 0.7,
  },
  pillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
  },
  pillLink: {
    color: Colors.accentText,
  },
  messages: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  dayLabel: {
    alignSelf: 'center',
    fontFamily: Fonts.bodyBold,
    fontSize: Type.caption,
    color: Colors.muted,
    backgroundColor: Colors.card,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  bubbleRow: {
    maxWidth: '80%',
    gap: 3,
  },
  bubbleRowMe: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubbleRowThem: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  bubbleMe: {
    backgroundColor: Colors.ink,
    borderBottomRightRadius: 6,
  },
  // Colors.card flips with the theme (white in light, a dark surface in dark) and pairs with ink.
  bubbleThem: {
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 6,
  },
  bubbleText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.ink,
  },
  bubbleTextMe: {
    color: Colors.background,
  },
  bubbleTime: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.caption,
    color: Colors.muted,
  },
  // The same pinned bar as the forms: card colour, a thin line on top.
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.card,
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: Colors.background,
    paddingHorizontal: 18,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: Fonts.bodyRegular,
    fontSize: 16,
    color: Colors.ink,
    maxHeight: 110,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonPressed: {
    opacity: 0.8,
  },
});
}
