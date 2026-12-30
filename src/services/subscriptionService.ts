import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Subscription } from '@/types/subscription';

type SubscriptionData = Omit<Subscription, 'id' | 'createdAt' | 'updatedAt'>;

export const subscriptionService = {
  subscribeToSubscriptions(userId: string, callback: (subscriptions: Subscription[]) => void) {
    const ref = collection(db, 'users', userId, 'subscriptions');
    return onSnapshot(ref, (snapshot) => {
      const subscriptions = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() } as Subscription))
        .sort((a, b) => a.nextBillingDate.localeCompare(b.nextBillingDate));
      callback(subscriptions);
    }, (error) => {
      console.error('SubscriptionService: subscriptions listener failed:', error);
      callback([]);
    });
  },

  async addSubscription(userId: string, subscription: SubscriptionData) {
    const ref = collection(db, 'users', userId, 'subscriptions');
    const result = await addDoc(ref, {
      ...subscription,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return result.id;
  },

  async updateSubscription(userId: string, subscription: Subscription) {
    const { id, createdAt: _createdAt, ...data } = subscription;
    await updateDoc(doc(db, 'users', userId, 'subscriptions', id), {
      ...data,
      updatedAt: Timestamp.now(),
    });
  },

  async deleteSubscription(userId: string, subscriptionId: string) {
    await deleteDoc(doc(db, 'users', userId, 'subscriptions', subscriptionId));
  },
};