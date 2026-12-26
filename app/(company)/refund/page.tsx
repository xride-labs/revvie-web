import type { Metadata } from 'next'
import {
  LegalCallout,
  LegalLayout,
  LegalSection as Section,
  LegalSubsection as Subsection,
} from '@/components/landing/legal-layout'

export const metadata: Metadata = {
  title: 'Refund and cancellation policy',
  description:
    "Revvie's refund and cancellation policy for Revvie Pro subscriptions and Marketplace transactions.",
}

export default function RefundPage() {
  return (
    <LegalLayout
      title="Refund and cancellation policy"
      subtitle="We want you to be happy with Revvie. Here's everything you need to know about cancellations and refunds."
      lastUpdated="June 27, 2026"
    >
      <div className="flex flex-col gap-12">
        <Section title="1. Overview">
          <p>
            This Refund &amp; Cancellation Policy governs refunds and cancellations for
            all paid services offered by XRide Labs through the Revvie Platform, including
            Revvie Pro subscriptions. This policy is consistent with applicable Indian
            consumer protection laws, including the Consumer Protection Act, 2019 and
            applicable RBI guidelines for digital payments.
          </p>
          <p>
            Revvie Pro and Brand Pro payments are processed by Dodo Payments. Refunds,
            where applicable, will be credited to the original payment method used at the
            time of purchase. Event tickets are paid to the event host directly, in cash
            at the gate or by UPI; Revvie does not process those payments, so ticket
            refunds are arranged with the host.
          </p>
        </Section>

        <Section title="2. Revvie Pro subscription">
          <LegalCallout>
            <p>
              <strong>Subscription plans available</strong>
            </p>
            <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2">
              <dt>Monthly subscription</dt>
              <dd className="text-text-primary">Billed every 30 days</dd>
              <dt>Annual subscription</dt>
              <dd className="text-text-primary">Billed once per year</dd>
            </dl>
          </LegalCallout>

          <p>
            Revvie Pro subscriptions are billed in advance on a recurring cycle (monthly
            or annually). By subscribing, you authorise XRide Labs to charge your selected
            payment method automatically at the start of each billing cycle.
          </p>
        </Section>

        <Section title="3. Free trial">
          <p>
            When a free trial is offered for Revvie Pro, the trial provides access to all
            Pro features for the trial duration at no charge. At the end of the trial
            period, your subscription will automatically convert to a paid plan and your
            payment method will be charged unless you cancel before the trial ends.
          </p>
          <p>
            Free trials are limited to one per user/account/device. Creating multiple
            accounts to obtain additional free trials is a violation of our Terms &amp;
            Conditions.
          </p>
        </Section>

        <Section title="4. Cancellation policy">
          <p>You may cancel your Revvie Pro subscription at any time through:</p>
          <ul>
            <li>
              The Revvie mobile app:{' '}
              <strong>Settings → Account → Subscription → Cancel Subscription</strong>
            </li>
            <li>
              Emailing us at <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a>{' '}
              with your account email and cancellation request
            </li>
          </ul>
          <p>
            <strong>When cancellation takes effect:</strong> Your cancellation takes
            effect at the end of your current billing period. You will continue to have
            access to Pro features until the end of the paid period. You will not be
            charged for the next billing cycle.
          </p>
          <p>
            Example: If you are on a monthly plan and cancel on the 15th day of your
            billing cycle, you retain Pro access until the end of that month. You will not
            be billed for the following month.
          </p>
        </Section>

        <Section title="5. Refund eligibility">
          <Subsection title="5.1 Monthly subscriptions">
            <p>
              Monthly subscriptions are generally <strong>non-refundable</strong> once the
              billing cycle has started. If you believe your charge was made in error,
              please contact us within 7 days of the charge at{' '}
              <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a> and we will
              review your case.
            </p>
          </Subsection>

          <Subsection title="5.2 Annual subscriptions">
            <p>
              If you purchase an annual Revvie Pro subscription and are not satisfied, you
              may request a <strong>full refund within 7 days</strong> of the initial
              purchase date, provided you have not made significant use of Pro-exclusive
              features during that period. After 7 days, annual subscriptions are
              non-refundable.
            </p>
          </Subsection>

          <Subsection title="5.3 Technical issues">
            <p>
              If a technical error on our part results in you being charged for a service
              you did not receive or could not access, you are entitled to a full refund
              for the affected period. Please contact us with details of the issue within
              14 days of the charge.
            </p>
          </Subsection>

          <Subsection title="5.4 Exceptional circumstances">
            <p>
              We evaluate refund requests outside the standard policy on a case-by-case
              basis. Factors we consider include the length of the subscription, extent of
              service use, and the nature of the request. We reserve the right to grant or
              deny such requests at our sole discretion.
            </p>
          </Subsection>
        </Section>

        <Section title="6. Non-refundable items">
          <p>The following are not eligible for refunds:</p>
          <ul>
            <li>
              Monthly subscriptions after the billing cycle has started (unless due to
              technical error).
            </li>
            <li>Annual subscriptions after the 7-day window has passed.</li>
            <li>
              Free trial periods that have converted to paid subscriptions (you must
              cancel before the trial ends).
            </li>
            <li>
              Subscriptions cancelled after the end of a free trial where the trial was
              used in full.
            </li>
            <li>Account terminations due to violations of our Terms &amp; Conditions.</li>
            <li>
              Promotional or discounted subscriptions, unless otherwise stated in the
              promotion terms.
            </li>
          </ul>
        </Section>

        <Section title="7. Marketplace transactions">
          <p>
            The Revvie Marketplace facilitates peer-to-peer transactions between users.
            XRide Labs is not a party to these transactions. As such:
          </p>
          <ul>
            <li>
              Refunds or returns for Marketplace purchases are governed by the terms
              agreed between the buyer and seller at the time of sale.
            </li>
            <li>
              We strongly recommend buyers and sellers agree to clear refund and return
              terms before completing a transaction.
            </li>
            <li>
              Disputes between buyers and sellers must be resolved between the parties
              directly. XRide Labs may offer limited mediation assistance but is not
              obligated to resolve such disputes.
            </li>
            <li>
              In cases of confirmed fraud, we may, at our sole discretion, assist in
              facilitating a refund or taking action against the fraudulent party.
            </li>
          </ul>
        </Section>

        <Section title="8. How to request a refund">
          <p>To request a refund, please follow these steps:</p>
          <ol>
            <li>
              <strong>Contact us</strong> at{' '}
              <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a> with the
              subject line <strong>&quot;Refund Request — [Your Username]&quot;</strong>.
            </li>
            <li>
              <strong>Include the following information:</strong>
              <ul>
                <li>Your registered email address</li>
                <li>Date of the charge</li>
                <li>Amount charged</li>
                <li>Reason for the refund request</li>
                <li>
                  The payment reference from your Dodo Payments receipt email, if
                  available
                </li>
              </ul>
            </li>
            <li>
              We will <strong>acknowledge your request within 2 business days</strong> and
              provide a resolution within 7 business days.
            </li>
          </ol>
        </Section>

        <Section title="9. Refund processing timeline">
          <ol className="list-none! border-t border-border pl-0!">
            <TimelineItem
              step="01"
              title="Request received"
              description="We acknowledge your refund request within 2 business days."
            />
            <TimelineItem
              step="02"
              title="Review"
              description="We review your request and verify eligibility within 5 business days."
            />
            <TimelineItem
              step="03"
              title="Refund initiated"
              description="Approved refunds are initiated within 7 business days of your request."
            />
            <TimelineItem
              step="04"
              title="Credit to account"
              description="Refunds take 5–10 business days to reflect in your account, depending on your bank or card issuer."
            />
          </ol>
          <p className="type-caption text-text-muted">
            Refunds are processed in INR to the original payment method. We are not
            responsible for currency conversion charges or fees levied by your bank.
          </p>
        </Section>

        <Section title="10. Chargebacks">
          <p>
            If you initiate a chargeback with your bank or card issuer without first
            contacting us, we reserve the right to suspend your account pending resolution
            of the chargeback. We encourage you to contact us directly to resolve payment
            disputes — we are committed to addressing legitimate concerns promptly.
          </p>
        </Section>

        <Section title="11. Changes to this policy">
          <p>
            We reserve the right to modify this Refund &amp; Cancellation Policy at any
            time. Changes will be effective upon posting to the Platform. Continued use of
            the Platform after changes constitutes acceptance of the updated policy. We
            encourage you to review this policy periodically.
          </p>
        </Section>

        <Section title="12. Contact us">
          <p>For any refund or cancellation queries, please reach out to us:</p>
          <LegalCallout>
            <p>
              <strong>XRide Labs — Support</strong>
            </p>
            <p>
              Email: <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a>
            </p>
            <p className="type-caption text-text-muted">
              Response time: 2 business days for acknowledgement, 7 business days for
              resolution
            </p>
          </LegalCallout>
        </Section>
      </div>
    </LegalLayout>
  )
}

function TimelineItem({
  step,
  title,
  description,
}: {
  step: string
  title: string
  description: string
}) {
  return (
    <li className="mt-0! grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-hairline py-4 pl-0!">
      <span aria-hidden className="type-metric-sm text-text-muted">
        {step}
      </span>
      <div>
        <p className="type-title-sm text-text-primary">{title}</p>
        <p className="mt-0.5 type-body-dense">{description}</p>
      </div>
    </li>
  )
}
