import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Stitch } from '@/components/stitch';
import { timeAgo } from '@/lib/time';
import { initialsOf } from '@/store/profile';
import {
  refreshConversations,
  useConversations,
  useConversationsHydrated,
  type ConversationSummary,
} from '@/store/conversations';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';
import { ChatIcon } from '@/components/icons';
import { EmptyState } from '@/components/empty-state';
import { RowListSkeleton } from '@/components/skeleton';

function ConversationRow({ item }: { item: ConversationSummary }) {
  const router = useRouter();
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const unread = item.unreadCount > 0;

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={() => router.push(`/chat/${item.id}`)}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initialsOf(item.otherName)}</Text>
      </View>
      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={[styles.sellerName, unread && styles.sellerNameUnread]} numberOfLines={1}>
            {item.otherName}
          </Text>
          <Text style={styles.time}>{timeAgo(item.lastMessageAt)}</Text>
        </View>
        {item.listingTitle && (
          <Text style={styles.listingTitle} numberOfLines={1}>
            About: {item.listingTitle}
          </Text>
        )}
        <Text style={[styles.lastMessage, unread && styles.lastMessageUnread]} numberOfLines={1}>
          {item.lastMessage ?? 'Say hello'}
        </Text>
      </View>
      {unread && <View style={styles.unreadDot} />}
    </Pressable>
  );
}

/** The Chats list, bare — no header, embeddable inside the Activity tab. */
export function ChatsList() {
  const router = useRouter();
  const conversations = useConversations();
  const hydrated = useConversationsHydrated();
  const [refreshing, setRefreshing] = useState(false);
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);

  return (
    <FlatList
      data={conversations}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={Colors.ink}
          onRefresh={async () => {
            setRefreshing(true);
            await refreshConversations();
            setRefreshing(false);
          }}
        />
      }
      ItemSeparatorComponent={() => (
        <View style={styles.separator}>
          <Stitch color={Colors.muted} thickness={1} />
        </View>
      )}
      ListEmptyComponent={
        hydrated ? (
          <EmptyState
            icon={<ChatIcon size={44} color={Colors.ink} />}
            title="No chats yet"
            text="When you message a seller, or a buyer answers your request, the chat shows up here."
            action={{ label: 'Find a part', onPress: () => router.push('/browse') }}
          />
        ) : (
          <RowListSkeleton />
        )
      }
      renderItem={({ item }) => <ConversationRow item={item} />}
    />
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  list: {
    flexGrow: 1,
    paddingBottom: Spacing.xxxl,
  },
  separator: {
    marginHorizontal: Spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  rowPressed: {
    opacity: 0.6,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.header,
    borderWidth: 1.5,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
  },
  avatarText: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.body,
    color: '#FFFFFF',
  },
  rowContent: {
    flex: 1,
    gap: 2,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  sellerName: {
    flex: 1,
    fontFamily: Fonts.headingSemiBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  sellerNameUnread: {
    fontFamily: Fonts.headingBold,
  },
  time: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.caption,
    color: Colors.muted,
  },
  listingTitle: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.caption,
    color: Colors.ink,
  },
  lastMessage: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
  },
  lastMessageUnread: {
    fontFamily: Fonts.bodyBold,
    color: Colors.ink,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  emptyState: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    gap: Spacing.xs,
  },
  loading: {
    paddingTop: Spacing.xxxl,
  },
  emptyTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.title,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    lineHeight: 19,
    color: Colors.muted,
  },
  });
}
