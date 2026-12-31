import type { Metadata } from 'next'
import Link from 'next/link'

import {
  GrievanceCallout,
  LegalLayout,
  LegalSection as Section,
  LegalSubsection as Subsection,
} from '@/components/landing/legal-layout'
import { SITE } from '@/config/site'

import { DeleteAccountPanel } from './_components/delete-account-panel'

export const metadata: Metadata = {
  title: 'Delete your account',
  description:
    'Delete your Revvie account and data, on this page, in the app or by email. What is deleted, what is kept and for how long. Revvie is made by XRide Labs.',
  alternates: { canonical: '/delete-account' },
}

function mailto(subject: string) {
  return `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}`
}

export default function DeleteAccountPage() {
  return (
    <LegalLayout
      title="Delete your Revvie account"
      subtitle="Delete your account and its data here, in the app, or by asking us. This page says what goes and what stays. Revvie is made by XRide Labs."
      lastUpdated="December 31, 2026"
    >
      <div className="flex flex-col gap-12">
        <Section title="1. Delete it on this page">
          <p>
            Deletion happens at once and cannot be undone: there is no grace period. If
            you sign in again afterwards, you get a new, empty account. Read{' '}
            <a href="#before-you-delete">before you delete</a> first.
          </p>
          <DeleteAccountPanel />
        </Section>

        <Section title="2. Delete it in the app">
          <p>
            In the Revvie Android app, open <strong>Settings</strong> and choose{' '}
            <strong>Delete Account</strong>. It deletes the same data as this page, and
            the documents you saved in the vault on that phone.
          </p>
        </Section>

        <Section title="3. Ask us to delete it">
          <p>
            You do not need the app. Email{' '}
            <a href={mailto('Delete my account')}>{SITE.contactEmail}</a> with “Delete my
            account” in the subject, from the email on your account. If you sign in with a
            phone number, or cannot sign in at all, give us that number or email.
          </p>
          <p>
            We check that the account is yours, usually reply within two working days, and
            delete it within 30 days. Use this route if you also want your chat messages
            and uploaded photos removed.
          </p>
        </Section>

        <Section title="4. Before you delete">
          <ul>
            <li>
              Want a copy of your data? In the app, open Settings, then Privacy &amp;
              Social Settings, then Export my data.
            </li>
            <li>
              If you own a club that still has other members, remove them or delete the
              club first. The account cannot be deleted until then.
            </li>
            <li>
              If your business has upcoming bookings, decline or cancel them first, for
              the same reason.
            </li>
            <li>
              If you host a paid event, refund anyone who has paid you. The event and its
              passes are deleted with your account.
            </li>
            <li>A paid Revvie plan is cancelled for you, so it does not charge again.</li>
          </ul>
        </Section>

        <Section title="5. What is deleted">
          <p>Removed from our database at once:</p>
          <ul>
            <li>
              your account and sign-in details: name, email, phone number, date of birth
              and profile
            </li>
            <li>your bikes, emergency contacts, saved places, routes and lists</li>
            <li>
              rides you created, with their GPS tracks, and your place in other
              riders&apos; rides
            </li>
            <li>your posts, comments, likes, reviews, follows, friends and squads</li>
            <li>your club memberships, and clubs you own that have no other members</li>
            <li>your marketplace listings, offers and wishlist</li>
            <li>events you created, your tickets and bookings, and your expenses</li>
            <li>businesses you own, with their services, products and ads</li>
            <li>
              your settings, notifications, push tokens, live location and any AI
              assistant key you added
            </li>
          </ul>
        </Section>

        <Section title="6. What is kept, and for how long">
          <Subsection title="Chat messages">
            <p>
              Messages are stored apart from your account and are not removed with it.
              Each chat clears them on its own timer: after 24 hours unless someone there
              chose 1 week or 30 days. Where disappearing messages are turned off, they
              stay until deleted. Photos sent in a chat follow the same rule. Delete your
              messages in the app before you delete your account, or use the email route
              in section 3 and we remove them.
            </p>
          </Subsection>
          <Subsection title="Photos and videos you uploaded">
            <p>
              Profile, bike, post, listing, ride, club and business pictures are files in
              our media storage. Deleting the account removes the profile, posts and
              listings that show them, not the files or our storage record of them, and
              anyone who has a file&apos;s link can still open it. Use the email route in
              section 3 and we remove the files within 30 days. Already deleted your
              account? Send us the links and we remove those.
            </p>
          </Subsection>
          <Subsection title="Safety records">
            <p>
              Reports you made (no longer linked to you), reports about you and
              clubs&apos; moderation logs are kept for as long as we need them to deal
              with abuse and meet legal duties. If you once asked us to recover an
              account, that request and the email or phone number on it are kept as a
              security record.
            </p>
          </Subsection>
          <Subsection title="SOS alerts">
            <p>
              A live-tracking link stops working 6 hours after the SOS ends. Alerts
              already sent stay in your contacts&apos; notifications and in the text
              messages on their phones.
            </p>
          </Subsection>
          <Subsection title="Payments, backups and logs">
            <ul>
              <li>
                Dodo Payments, which takes payment for Revvie plans, keeps its own records
                of your payments as the law requires.
              </li>
              <li>
                Encrypted database backups are kept for up to 9 weeks, then deleted. Your
                data stays in them until then.
              </li>
              <li>
                Crash reports and usage events carry your account ID, not your name, and
                expire on the schedules of the services that hold them (Sentry and
                PostHog).
              </li>
              <li>Emails you sent us stay in our mailbox.</li>
              <li>
                Anything kept only on your phone, such as AI chat history and offline
                maps, stays until you clear the app&apos;s storage or uninstall it.
              </li>
            </ul>
          </Subsection>
        </Section>

        <Section title="7. Delete some data and keep your account">
          <p>
            In the app you can delete your own chat messages, rides you created, bikes,
            marketplace listings and emergency contacts. For anything else, such as posts
            or photos, email <a href={mailto('Delete my data')}>{SITE.contactEmail}</a>{' '}
            with “Delete my data” in the subject and say what. We do it within 30 days.
            The <Link href="/privacy">Privacy Policy</Link> lists everything we collect.
          </p>
        </Section>

        <Section title="8. Complaints">
          <p>
            If we have not handled your request, or you disagree with what we did, write
            to our grievance officer.
          </p>
          <GrievanceCallout />
        </Section>
      </div>
    </LegalLayout>
  )
}
