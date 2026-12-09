import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, useMemo } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { BottomBar, FormCard, useFormStyles } from '@/components/form';
import { ArrowLeftIcon, ChatIcon, StarIcon } from '@/components/icons';
import { NumberPlate } from '@/components/number-plate';
import { OfferCard } from '@/components/offer-card';
import { PhotoViewer } from '@/components/photo-viewer';
import { RatePersonSheet } from '@/components/rate-person-sheet';
import { PriceStepper } from '@/components/price-stepper';
import { PriceTag } from '@/components/price-tag';
import { ScreenHeader } from '@/components/screen-header';
import { RowListSkeleton } from '@/components/skeleton';
import { showAlert } from '@/lib/alert';
import { success, tapLight } from '@/lib/haptics';
import {
  acceptOffer,
  cancelMatch,
  completeMatch,
  counterOffer,
  fetchMyOffer,
  respondToCounterOffer,
  submitOffer,
  useMyOfferForRequest,
  useOffersForRequest,
  withdrawOffer,
  type RequestOffer,
} from '@/lib/offers';
import { fetchCategoryPriceGuidance, type PriceGuidance } from '@/lib/price-guidance';
import { fetchBuyerRating, fetchMyReview, submitReview } from '@/lib/reviews';
import { useSignedRequestPhotoUrls } from '@/lib/signed-urls';
import { useSession } from '@/store/auth';
import { useConversationForRequest } from '@/store/conversations';
import { useMyRequests, type PartRequest } from '@/store/my-requests';
import { useOpenRequests } from '@/store/open-requests';
import { fetchRequestById, useLiveRequestStatus } from '@/store/remote-requests';
import { Fonts, Spacing, Type, useColors, type ColorPalette } from '@/theme';

const STATUS_LABEL = { Open: 'Open for offers', Matched: 'Deal agreed', Closed: 'Closed' } as const;

function statusColor(status: 'Open' | 'Matched' | 'Closed', Colors: ColorPalette) {
  if (status === 'Open') return Colors.success;
  if (status === 'Matched') return Colors.accentText;
  return Colors.muted;
}

/** The big line at the top of your own request. */
function buyerHeadline(request: PartRequest, offers: RequestOffer[], loading: boolean) {
  if (request.status === 'Matched') return 'You have a deal';
  if (request.status === 'Closed') return offers.some((o) => o.status === 'accepted') ? 'Deal done' : 'Request closed';
  if (loading) return 'Checking for offers';
  const live = offers.filter((o) => o.status === 'pending' || o.status === 'countered').length;
  if (live === 0) return 'Waiting for offers';
  return `${live} ${live === 1 ? 'seller' : 'sellers'} answered`;
}

export default function RequestDetailScreen() {
  const Colors = useColors();
  const styles = useMemo(() => createStyles(Colors), [Colors]);
  const form = useFormStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const myRequests = useMyRequests();
  const openRequests = useOpenRequests();
  const localRequest = myRequests.find((r) => r.id === id) ?? openRequests.find((r) => r.id === id);
  const [remoteRequest, setRemoteRequest] = useState<PartRequest | null>(null);
  const liveStatus = useLiveRequestStatus(id);
  const baseRequest = localRequest ?? remoteRequest ?? undefined;
  const request = baseRequest && liveStatus ? { ...baseRequest, status: liveStatus.status, matchedOfferId: liveStatus.matchedOfferId } : baseRequest;
  // The second half covers a request you just posted when the list refresh after it failed.
  const isOwn = myRequests.some((r) => r.id === id) || (session !== null && baseRequest?.userId === session.user.id);
  const myConversation = useConversationForRequest(id);

  // Neither of the two local caches above cover a seller revisiting their own Matched
  // or Closed deal (it's not "theirs" and it's no longer Open) — fall back to fetching
  // it directly, which RLS permits for exactly that case.
  useEffect(() => {
    if (!id || localRequest || remoteRequest) return;
    fetchRequestById(id).then(setRemoteRequest);
  }, [id, localRequest, remoteRequest]);

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const { offers, loading: offersLoading, refetch: refetchOffers } = useOffersForRequest(id, isOwn);
  const { myOffer, setMyOffer } = useMyOfferForRequest(id, !isOwn);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [countering, setCountering] = useState<string | null>(null);
  const [respondingToCounter, setRespondingToCounter] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [rateSheetOpen, setRateSheetOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // The buyer's reputation, shown to a prospective seller deciding whether to bid.
  const [buyerRating, setBuyerRating] = useState<{ avgRating: number; reviewCount: number } | null | undefined>(undefined);
  const [priceGuidance, setPriceGuidance] = useState<PriceGuidance | null>(null);

  const signedUrls = useSignedRequestPhotoUrls(request?.photos ?? []);
  const photoSources = signedUrls.filter((uri) => uri !== '').map((uri) => ({ uri }));

  useEffect(() => {
    if (isOwn || !request?.userId) return;
    fetchBuyerRating(request.userId).then(setBuyerRating);
  }, [isOwn, request?.userId]);

  useEffect(() => {
    if (isOwn || !request?.categoryId) return;
    fetchCategoryPriceGuidance(request.categoryId).then(setPriceGuidance);
  }, [isOwn, request?.categoryId]);

  useEffect(() => {
    // Seeds the price field from the request's budget exactly once, when it first
    // arrives — not on every render, so editing the field afterwards sticks.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (request?.budget !== undefined && price === '') setPrice(String(request.budget));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.budget]);

  if (!request) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ScreenHeader title="Request" />
        <Text style={styles.notFound}>Request not found.</Text>
      </View>
    );
  }

  const accept = async (offerId: string) => {
    setAccepting(offerId);
    const result = await acceptOffer(offerId);
    setAccepting(null);
    if ('error' in result) {
      showAlert('Couldn’t accept that offer', result.error);
      return;
    }
    success();
    router.push(`/chat/${result.conversationId}`);
  };

  const submit = async () => {
    const value = Number(price);
    if (!Number.isFinite(value) || value <= 0) {
      showAlert('Add a price', 'Enter what you’d charge for this.');
      return;
    }
    if (submitting) return;
    tapLight();
    setSubmitting(true);
    const problem = await submitOffer(request.id, value, message.trim());
    setSubmitting(false);
    if (problem) {
      showAlert('Couldn’t send your offer', problem);
      return;
    }
    success();
    setMyOffer(await fetchMyOffer(request.id));
  };

  const withdraw = async () => {
    if (!myOffer) return;
    const problem = await withdrawOffer(myOffer.id);
    if (problem) {
      showAlert('Couldn’t withdraw your offer', problem);
      return;
    }
    setMyOffer({ ...myOffer, status: 'withdrawn' });
  };

  const counter = async (offerId: string, value: number) => {
    setCountering(offerId);
    const problem = await counterOffer(offerId, value);
    setCountering(null);
    if (problem) {
      showAlert('Couldn’t send your counter', problem);
      return;
    }
    success();
    refetchOffers();
  };

  const respondToCounter = async (accept: boolean) => {
    if (!myOffer || respondingToCounter) return;
    setRespondingToCounter(true);
    const result = await respondToCounterOffer(myOffer.id, accept);
    setRespondingToCounter(false);
    if ('error' in result) {
      showAlert('Couldn’t respond to the counter', result.error);
      return;
    }
    success();
    if (accept && result.conversationId) {
      router.push(`/chat/${result.conversationId}`);
      return;
    }
    setMyOffer(await fetchMyOffer(request.id));
  };

  const cancelMatchConfirmed = async () => {
    if (cancelling) return;
    setCancelling(true);
    const problem = await cancelMatch(request.id);
    setCancelling(false);
    if (problem) {
      showAlert('Couldn’t cancel the match', problem);
      return;
    }
    success();
    if (isOwn) refetchOffers();
    else setMyOffer(await fetchMyOffer(request.id));
    // The fallback fetch below (see the effect near the top) isn't tied into the
    // myRequests/openRequests refresh cancelMatch() already triggered, so a seller
    // relying on it would otherwise keep seeing the stale pre-cancel status.
    if (remoteRequest) setRemoteRequest(await fetchRequestById(request.id));
  };

  const confirmCancelMatch = () =>
    showAlert('Cancel this match?', `“${request.partName}” will reopen for new offers. This can’t be undone.`, [
      { text: 'Never mind', style: 'cancel' },
      { text: 'Cancel match', style: 'destructive', onPress: cancelMatchConfirmed },
    ]);

  const completeMatchConfirmed = async () => {
    if (completing) return;
    setCompleting(true);
    const problem = await completeMatch(request.id);
    setCompleting(false);
    if (problem) {
      showAlert('Couldn’t mark this complete', problem);
      return;
    }
    success();
    // Same staleness issue as cancelMatchConfirmed above — refresh the fallback fetch too.
    if (remoteRequest) setRemoteRequest(await fetchRequestById(request.id));
    // Prompt for a rating right away rather than leaving it to the passive banner
    // in the chat thread — completion is the moment people are most likely to
    // actually do it. Only for a conversation that exists and isn't rated yet.
    if (myConversation) {
      const existing = await fetchMyReview(myConversation.id);
      if (!existing) setRateSheetOpen(true);
    }
  };

  const rateOtherPerson = async (rating: number, comment: string) => {
    if (!myConversation) return 'Couldn’t find the conversation for this deal.';
    const problem = await submitReview(myConversation.id, myConversation.otherUserId, rating, comment);
    if (problem) {
      showAlert('Couldn’t submit your rating', problem);
      return problem;
    }
    success();
    return null;
  };

  const canActOnMatch = request.status === 'Matched' && (isOwn || myOffer?.status === 'accepted');

  const matchActions = canActOnMatch && (
    <View style={styles.matchActions}>
      <View style={styles.offerAcceptFlex}>
        <Button
          label={completing ? 'One moment…' : 'Mark as completed'}
          variant="primary"
          onPress={completeMatchConfirmed}
        />
      </View>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={confirmCancelMatch} disabled={cancelling}>
        <Text style={styles.withdrawText}>{cancelling ? '…' : 'Cancel'}</Text>
      </Pressable>
    </View>
  );
  const details = (
    <>
      {request.notes !== '' && <Text style={styles.notes}>{request.notes}</Text>}

      {photoSources.length > 0 && (
        <View style={styles.thumbs}>
          {photoSources.map((source, index) => (
            <Pressable accessibilityRole="button" key={index} style={({ pressed }) => [styles.thumb, pressed && styles.pressed]} onPress={() => setViewerIndex(index)}>
              <Image source={source} style={styles.thumbImage} contentFit="cover" />
            </Pressable>
          ))}
        </View>
      )}
    </>
  );
  const overlays = (
    <>
      <PhotoViewer sources={photoSources} index={viewerIndex} onClose={() => setViewerIndex(null)} />
      {myConversation && (
        <RatePersonSheet
          visible={rateSheetOpen}
          onClose={() => setRateSheetOpen(false)}
          personName={myConversation.otherName}
          onSubmit={rateOtherPerson}
        />
      )}
    </>
  );

  if (isOwn) {
    const leadId = offers.find((o) => o.status === 'pending')?.id;
    return (
      <View style={styles.screen}>
        <KeyboardAvoidingView behavior="padding" style={styles.flex}>
          <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }} bounces={false} keyboardShouldPersistTaps="handled">
            <View style={[styles.hero, { paddingTop: insets.top + Spacing.sm }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={({ pressed }) => [styles.heroBack, pressed && styles.pressed]}
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
                <ArrowLeftIcon size={20} color={Colors.ink} />
              </Pressable>
              <Text style={styles.heroTitle} accessibilityRole="header">
                {buyerHeadline(request, offers, offersLoading)}
              </Text>
              <View style={styles.heroRow}>
                <View style={styles.heroPart}>
                  <Text style={styles.heroPartName}>{request.partName}</Text>
                  {request.vehicle !== '' && <NumberPlate label={request.vehicle} />}
                </View>
                <View style={styles.heroPrice}>
                  <Text style={styles.heroPriceLabel}>Your price</Text>
                  <Text style={styles.heroPriceValue}>{request.budget !== undefined ? `$${request.budget}` : 'Any'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.offers}>
              {matchActions}
              <Text style={styles.meta}>{request.source === 'Any' ? 'Local or import' : request.source}</Text>
              {details}
              {offersLoading ? (
                <RowListSkeleton rows={2} />
              ) : offers.length === 0 ? (
                <EmptyState
                  icon={<ChatIcon size={44} color={Colors.ink} />}
                  title="No offers yet"
                  text="Sellers who can help will offer a price here. You’ll get a note when one does."
                />
              ) : (
                offers.map((offer) => (
                  <OfferCard
                    // A new status starts the card fresh, so an old counter box doesn't stay open.
                    key={`${offer.id}-${offer.status}`}
                    offer={offer}
                    lead={offer.id === leadId}
                    accepting={accepting === offer.id}
                    countering={countering === offer.id}
                    onAccept={() => accept(offer.id)}
                    onCounter={(value) => counter(offer.id, value)}
                  />
                ))
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
        {overlays}
      </View>
    );
  }

  const offerLive = myOffer !== undefined && myOffer !== null && myOffer.status !== 'withdrawn';
  const showOfferForm = myOffer !== undefined && !offerLive && request.status === 'Open' && session !== null;
  const status = statusColor(request.status, Colors);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScreenHeader title={request.partName} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryLeft}>
              <View style={styles.statusPill}>
                <View style={[styles.statusDot, { backgroundColor: status }]} />
                <Text style={[styles.statusText, { color: status }]}>{STATUS_LABEL[request.status]}</Text>
              </View>
              {request.vehicle !== '' && <NumberPlate label={request.vehicle} />}
            </View>
            {request.budget !== undefined && (
              <View style={styles.summaryPrice}>
                <Text style={styles.summaryPriceLabel}>Buyer’s price</Text>
                <Text style={styles.summaryPriceValue}>${request.budget}</Text>
              </View>
            )}
          </View>
          {details}
          <Text style={styles.meta}>{request.source === 'Any' ? 'Local or import' : request.source}</Text>
          {buyerRating !== undefined && (
            <View style={styles.buyerRatingRow}>
              <StarIcon size={13} color={buyerRating ? undefined : Colors.muted} />
              <Text style={styles.buyerRatingText}>
                {buyerRating ? `Buyer rated ${buyerRating.avgRating.toFixed(1)} (${buyerRating.reviewCount})` : 'New buyer'}
              </Text>
            </View>
          )}
        </View>

        {matchActions}

        {myOffer === undefined ? (
          <RowListSkeleton rows={1} />
        ) : offerLive ? (
          <View style={styles.offerBlock}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your offer</Text>
              <View style={styles.offerRow}>
                <PriceTag price={myOffer.price} size="lg" />
                <Text style={styles.myOfferStatus}>
                  {myOffer.status === 'accepted'
                    ? '✓ Accepted. Say hello in chat'
                    : myOffer.status === 'declined'
                      ? 'Not chosen this time'
                      : myOffer.status === 'cancelled'
                        ? 'This deal was cancelled'
                        : myOffer.status === 'countered'
                          ? `Buyer countered: $${myOffer.counterPrice}`
                          : 'Waiting for the buyer'}
                </Text>
              </View>
              {myOffer.message !== '' && <Text style={styles.offerMessage}>“{myOffer.message}”</Text>}
              {myOffer.status === 'countered' && (
                <View style={styles.offerActions}>
                  <View style={styles.offerAcceptFlex}>
                    <Button label={respondingToCounter ? 'One moment…' : 'Accept counter'} variant="primary" onPress={() => respondToCounter(true)} />
                  </View>
                  <Pressable accessibilityRole="button" style={({ pressed }) => [styles.textLink, pressed && styles.pressed]} onPress={() => respondToCounter(false)}>
                    <Text style={styles.counterLinkText}>Decline</Text>
                  </Pressable>
                </View>
              )}
              {myOffer.status === 'accepted' && myConversation && (
                <Button label="Open chat" variant="primary" onPress={() => router.push(`/chat/${myConversation.id}`)} />
              )}
            </View>
            {myOffer.status === 'pending' && (
              <Pressable accessibilityRole="button" style={({ pressed }) => [styles.withdrawLink, pressed && styles.pressed]} onPress={withdraw}>
                <Text style={styles.withdrawText}>Withdraw offer</Text>
              </Pressable>
            )}
          </View>
        ) : request.status !== 'Open' ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>This request is no longer open for offers.</Text>
          </View>
        ) : !session ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Sign in to make an offer on this request.</Text>
            <Button label="Sign in" variant="outline" onPress={() => router.push('/sign-in')} />
          </View>
        ) : (
          <FormCard>
            <Text style={styles.cardTitle}>Your offer</Text>
            <PriceStepper value={price} onChange={setPrice} label="your offer" />
            {priceGuidance && (
              <Text style={form.hint}>
                Similar parts closed at ${priceGuidance.minPrice}–${priceGuidance.maxPrice} recently (avg ${priceGuidance.avgPrice}).
              </Text>
            )}
            <View style={form.field}>
              <Text style={form.label}>Message (optional)</Text>
              <TextInput
                style={[form.input, form.inputMultiline]}
                placeholder="e.g. In stock, used condition, ready today"
                placeholderTextColor={Colors.placeholder}
                value={message}
                onChangeText={setMessage}
                multiline
              />
            </View>
          </FormCard>
        )}
      </ScrollView>
      {showOfferForm && (
        <BottomBar>
          <Button
            label={submitting ? 'Sending…' : price !== '' ? `Send offer for $${price}` : 'Send offer'}
            variant="primary"
            onPress={submit}
          />
        </BottomBar>
      )}
      {overlays}
    </KeyboardAvoidingView>
  );
}

function createStyles(Colors: ColorPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  hero: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl + 28,
  },
  heroBack: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: Colors.accentInk,
    marginTop: Spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.md,
  },
  heroPart: {
    flex: 1,
    gap: Spacing.sm,
  },
  heroPartName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  heroPrice: {
    alignItems: 'flex-end',
  },
  heroPriceLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
    lineHeight: 22,
    color: Colors.accentInk,
  },
  heroPriceValue: {
    fontFamily: Fonts.headingBold,
    fontSize: Type.heading,
    color: Colors.accentInk,
  },
  // Rides up over the orange with round corners, like the sheet on Home.
  offers: {
    marginTop: -28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
    gap: Spacing.md,
  },
  center: {
    alignItems: 'center',
  },
  notFound: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.body,
    color: Colors.muted,
    marginTop: Spacing.xxxl,
  },
  body: {
    padding: Spacing.xl,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  cardTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: 17,
    color: Colors.ink,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  summaryLeft: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 13,
    backgroundColor: Colors.background,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.small,
  },
  summaryPrice: {
    alignItems: 'flex-end',
  },
  summaryPriceLabel: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.small,
    color: Colors.muted,
  },
  summaryPriceValue: {
    fontFamily: Fonts.display,
    fontSize: 34,
    lineHeight: 40,
    color: Colors.ink,
  },
  matchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  meta: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.small,
    color: Colors.muted,
  },
  buyerRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  buyerRatingText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.small,
    color: Colors.muted,
  },
  notes: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    color: Colors.ink,
    lineHeight: 21,
  },
  thumbs: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.cardImage,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.7,
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    color: Colors.muted,
    lineHeight: 21,
  },
  offerBlock: {
    gap: Spacing.xs,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  offerMessage: {
    fontFamily: Fonts.bodyRegular,
    fontSize: Type.body,
    color: Colors.muted,
    lineHeight: 21,
  },
  offerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  offerAcceptFlex: {
    flex: 1,
  },
  textLink: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  counterLinkText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  myOfferStatus: {
    flex: 1,
    fontFamily: Fonts.bodyBold,
    fontSize: Type.body,
    color: Colors.ink,
  },
  withdrawLink: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  withdrawText: {
    fontFamily: Fonts.bodyBold,
    fontSize: Type.body,
    color: Colors.danger,
  },
});
}
