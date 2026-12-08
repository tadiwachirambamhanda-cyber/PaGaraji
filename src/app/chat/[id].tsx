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

import { ArrowLeftIcon, ChatIcon, SendIcon, StarIcon } from '@/components/icons';
import { LiveLocationPanel } from '@/components/live-location-panel';
import { RatePersonSheet } from '@/components/rate-person-sheet';
import { showAlert } from '@/lib/alert';
import { success, tapLight } from '@/lib/haptics';
import { fetchConversationContactPhone, markConversationRead, sendChatMessage, useThreadMessages } from '@/lib/messages';
import { useReducedMotion } from '@/lib/reduced-motion';
import { fetchMyReview, submitReview, type SellerReview } from '@/lib/reviews';
import { useSession } from '@/store/auth';
import { refreshConversations, useConversation } from '@/store/conversations';
import { initialsOf } from '@/store/profile';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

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
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
            <ChatIcon size={18} color={Colors.accentInk} />
          </Pressable>
        )}
      </View>

      {conversation.requestId !== null && (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.requestLink, pressed && styles.rateBannerPressed]}
          onPress={() => router.push(`/request/${conversation.requestId}`)}>
          <Text style={styles.requestLinkText}>View request →</Text>
        </Pressable>
      )}

      {myReview === null && (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.rateBanner, pressed && styles.rateBannerPressed]}
          onPress={() => setRateSheetOpen(true)}>
          <StarIcon size={15} />
          <Text style={styles.rateBannerText}>
            {conversation.isBuyer ? `Bought something? Rate ${conversation.otherName}` : `Sold something? Rate ${conversation.otherName}`}
          </Text>
        </Pressable>
      )}
      {myReview && (
        <View style={styles.rateBanner}>
          <StarIcon size={15} />
          <Text style={styles.rateBannerText}>
            You rated {conversation.otherName} {myReview.rating}/5
          </Text>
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
            <View style={styles.emptyThread}>
              <ActivityIndicator color={Colors.muted} />
            </View>
          ) : (
            <View style={styles.emptyThread}>
              <Text style={styles.emptyThreadTitle}>Say hello to {conversation.otherName}</Text>
              <Text style={styles.emptyThreadText}>Ask about availability, price, or delivery.</Text>
            </View>
          )
        }
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const mine = item.senderId === session?.user.id;
          return (
            <View style={[styles.bubbleRow, mine ? styles.bubbleRowMe : styles.bubbleRowThem]}>
              <View style={[styles.bubble, mine ? styles.bubbleMe : styles.bubbleThem]}>
                <Text style={[styles.bubbleText, mine && styles.bubbleTextMe]}>{item.body}</Text>
              </View>
              <Text style={styles.bubbleTime}>
                {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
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
          {sending ? <ActivityIndicator color="#FFFFFF" size="small" /> : <SendIcon size={18} color="#FFFFFF" />}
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
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonPressed: {
    opacity: 0.7,
  },
  whatsappIcon: {
    backgroundColor: Colors.whatsapp,
    borderColor: Colors.whatsapp,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
  },
  avatarText: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.body,
    color: Colors.accentInk,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  headerName: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  headerListing: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.caption,
    color: Colors.ink,
  },
  rateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    // Was a hardcoded light cream that never changed with theme, paired with
    // `rateBannerText`'s `Colors.ink` — same light-on-light bug as the chat
    // bubble above. `cardImage` is the token meant to flip.
    backgroundColor: Colors.cardImage,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rateBannerPressed: {
    opacity: 0.7,
  },
  // The only route back to this deal's request screen (status, offer, Mark as
  // completed) once you've left the accept-flow's initial redirect here —
  // without it a seller who accepted an offer had no way back to complete it.
  requestLink: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  requestLinkText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
  },
  rateBannerText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    color: Colors.ink,
  },
  messages: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  emptyThread: {
    alignItems: 'center',
    gap: 4,
    paddingTop: Spacing.xxxl,
  },
  emptyThreadTitle: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: Type.title,
    color: Colors.ink,
    textAlign: 'center',
  },
  emptyThreadText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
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
    borderRadius: 14,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  bubbleMe: {
    backgroundColor: Colors.header,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    borderBottomRightRadius: 4,
  },
  // Was a hardcoded light tan that never changed with theme, paired with
  // `bubbleText`'s `Colors.ink` — in dark mode `ink` flips to light cream, so
  // light-on-light made the other person's messages unreadable. `Colors.card`
  // is the token actually meant to flip (white in light mode, a dark surface in
  // dark mode) and pairs correctly with `ink` in both themes.
  bubbleThem: {
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    lineHeight: 20,
    color: Colors.ink,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
  },
  bubbleTime: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.caption,
    color: Colors.muted,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  input: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    borderRadius: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    color: Colors.ink,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.header,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonPressed: {
    opacity: 0.8,
  },
});
}
