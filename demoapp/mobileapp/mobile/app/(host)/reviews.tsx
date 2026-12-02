import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  EmptyState,
  InputField,
  ScreenWrapper,
  StatusBanner,
} from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

export default function HostReviewsScreen() {
  const { reviews, apartments, currentUser, replyToReview, reportReview } = useAppState();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | undefined>();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myApartments = apartments.filter((a) => a.hostId === hostId);
  const myAptMap = new Map(myApartments.map((a) => [a.id, a.title]));
  const hostReviews = reviews.filter((r) => myAptMap.has(r.apartmentId));
  const avgRating =
    hostReviews.length > 0
      ? (hostReviews.reduce((s, r) => s + r.rating, 0) / hostReviews.length).toFixed(1)
      : '4.9';

  return (
    <ScreenWrapper padded={false} keyboardAvoid>
      <DemoBanner roleLabel="HOST REVIEWS" note="View, reply & report reviews" />
      <AppHeader
        title="Guest Reviews"
        subtitle={`${hostReviews.length} review(s) • ${avgRating} average`}
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        {hostReviews.length === 0 ? (
          <EmptyState
            icon="star-outline"
            title="No reviews yet"
            message="Guest reviews after completed stays on your apartments will appear here."
          />
        ) : (
          hostReviews.map((rev) => (
            <Card key={rev.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.author}>{rev.guestName}</Text>
                <Text style={styles.stars}>{'★'.repeat(rev.rating)}</Text>
              </View>
              <Text style={styles.date}>
                {myAptMap.get(rev.apartmentId) || 'Roamverly Stay'} • {rev.createdAt}
              </Text>
              <Text style={styles.body}>{rev.comment}</Text>

              {rev.hostReply ? (
                <View style={styles.replyBox}>
                  <Text style={styles.replyLabel}>Your Reply</Text>
                  <Text style={styles.replyText}>{rev.hostReply}</Text>
                </View>
              ) : (
                <View style={{ marginTop: 10 }}>
                  <InputField
                    placeholder="Write a public reply..."
                    value={replyDrafts[rev.id] || ''}
                    onChangeText={(txt) => {
                      setReplyDrafts((prev) => ({ ...prev, [rev.id]: txt }));
                      setReplyErrors((prev) => {
                        const copy = { ...prev };
                        delete copy[rev.id];
                        return copy;
                      });
                    }}
                    error={replyErrors[rev.id]}
                  />
                  <View style={styles.actions}>
                    <Button
                      title="Post Reply"
                      size="sm"
                      variant="gold"
                      onPress={() => {
                        const txt = replyDrafts[rev.id]?.trim();
                        if (!txt) {
                          setReplyErrors((prev) => ({
                            ...prev,
                            [rev.id]: 'Write a reply before posting.',
                          }));
                          return;
                        }
                        replyToReview(rev.id, txt);
                        setNotice(`Reply posted for ${rev.guestName}'s review.`);
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={rev.reported ? 'Reported' : 'Report'}
                      size="sm"
                      variant="outline"
                      disabled={rev.reported}
                      onPress={() => {
                        reportReview(rev.id);
                        setNotice('Review flagged for external moderation.');
                      }}
                    />
                  </View>
                </View>
              )}

              {rev.reported ? (
                <Badge
                  label="Flagged for external review"
                  bg={SemanticColors.warningSoft}
                  fg={SemanticColors.warning}
                />
              ) : null}
            </Card>
          ))
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 12 },
  card: { gap: 6 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  author: { ...Typography.h3, color: BrandColors.deepNavy },
  stars: { color: BrandColors.warmGold, fontWeight: '700' },
  date: { ...Typography.caption, color: SemanticColors.textMuted },
  body: { ...Typography.body, color: BrandColors.charcoal, marginTop: 2 },
  replyBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: Radii.sm,
    backgroundColor: SemanticColors.background,
  },
  replyLabel: { ...Typography.caption, color: BrandColors.deepNavy, fontWeight: '700' },
  replyText: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10 },
});

