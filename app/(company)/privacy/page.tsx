import type { Metadata } from 'next'
import Link from 'next/link'
import {
  GrievanceCallout,
  LegalLayout,
  LegalSection as Section,
  LegalSubsection as Subsection,
} from '@/components/landing/legal-layout'

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'Learn how Revvie collects, uses, and protects your personal data.',
}

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy policy"
      subtitle="Your privacy matters to us. This policy explains what data we collect, how we use it, and your rights as a Revvie user."
      lastUpdated="January 1, 2027"
    >
      <div className="flex flex-col gap-12">
        <Section title="1. Introduction">
          <p>
            XRide Labs (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), based in
            Bengaluru, India, is the developer of Revvie, a social and safety app for
            motorcycle riders. This Privacy Policy explains how we collect, use, disclose,
            and safeguard your information when you use the Revvie mobile application and
            website (collectively, the &quot;Platform&quot;).
          </p>
          <p>
            This policy complies with the Information Technology Act, 2000, the
            Information Technology (Reasonable Security Practices and Procedures and
            Sensitive Personal Data or Information) Rules, 2011, and India&apos;s Digital
            Personal Data Protection Act, 2023 (&quot;DPDPA 2023&quot;).
          </p>
          <p>
            By using the Platform, you consent to the data practices described in this
            Privacy Policy. If you do not agree, please discontinue use of the Platform.
          </p>
        </Section>

        <Section title="2. Information we collect">
          <Subsection title="2.1 Information you provide directly">
            <ul>
              <li>
                <strong>Account Information:</strong> Name, username, email address, phone
                number, date of birth, and profile photo. Riders sign in with a one-time
                code sent to their email or phone, with Google, or with a passkey; we do
                not ask riders for a password.
              </li>
              <li>
                <strong>Profile Information:</strong> Bio, motorcycle details (make,
                model, year, registration number), riding experience, home city and social
                links you choose to share. The app downloaded from this website also lets
                you add your blood group if you wish; the Google Play version does not ask
                for it.
              </li>
              <li>
                <strong>User Content:</strong> Posts, photos, videos, ride reviews,
                marketplace listings, events, clubs and business pages you create. The
                camera and your photo library are used only for the pictures and videos
                you choose to add.
              </li>
              <li>
                <strong>Communications:</strong> Messages sent through in-app chat,
                including photos and locations you share there, support requests, and
                feedback.
              </li>
              <li>
                <strong>Bookings and Expenses:</strong> Services you book, event passes
                you get, and ride expenses you split. Revvie only records who owes what;
                no money moves through it.
              </li>
              <li>
                <strong>Payment Information:</strong> When you subscribe to Revvie Lite,
                Revvie Pro or Brand Pro, payment details are processed by Dodo Payments.
                We do not store your full card or bank details on our servers. Service
                bookings and event tickets are paid to the business or organiser directly;
                Revvie does not process those payments.
              </li>
              <li>
                <strong>Emergency Contacts:</strong> Names, phone numbers and, if you add
                them, email addresses of contacts you designate for SOS features.
              </li>
              <li>
                <strong>Garage records:</strong> For each bike you can keep fuel and
                charging fills (date, odometer reading, quantity, price, fuel station name
                and notes), service and repair history (parts, cost, workshop, notes),
                reminders, odometer readings, running costs, purchase price, monthly
                budget, tyre and tank or battery details, and accessories with warranty
                dates. You can add photos of receipts and service work. When a business
                marks your Revvie booking as done or paid, it is added to that bike&apos;s
                service history.
              </li>
              <li>
                <strong>Imported files:</strong> If you import a CSV file, for example
                from another fuel log app, its contents are sent to our server and the
                entries in it are saved to your garage. We do not keep the file itself.
              </li>
            </ul>
          </Subsection>
          <Subsection title="2.2 Information collected automatically">
            <ul>
              <li>
                <strong>Location Data:</strong> GPS position, speed, heading and route
                when you record a ride, share your location or raise an SOS, and your
                approximate area for nearby content, with your permission. You can disable
                location access at any time in your device settings. When you log a fuel
                or charging fill as it happens, and you have already allowed location, we
                save where you were with that entry so it can show on your fill-up map. It
                stays until you remove it or delete the entry, the bike or your account.
                Where the app shows that your location is saved with a fill, you can
                remove it there.
              </li>
              <li>
                <strong>Device Information:</strong> Device type, operating system, app
                version, mobile network information, IP address and a push notification
                token. We do not use your phone&apos;s advertising ID.
              </li>
              <li>
                <strong>Usage Data:</strong> Features accessed, screens viewed, buttons
                tapped, time spent, what you search for, ads you see, tap, hide or report,
                and crash logs.
              </li>
              <li>
                <strong>Log Data:</strong> IP addresses, browser type, referring URLs, and
                dates/times of access when using our website.
              </li>
              <li>
                <strong>Sensor Data:</strong> Accelerometer and other motion sensor data
                when you have enabled crash, fall or snatch detection. The readings stay
                on your phone, except a short snapshot sent with an SOS.
              </li>
            </ul>
          </Subsection>
          <Subsection title="2.3 Contacts, voice and documents">
            <ul>
              <li>
                <strong>Phone contacts:</strong> If you allow the app to read your
                contacts to find friends, it sends the name, phone number and email
                address of each contact to our server to see who already rides with
                Revvie. We use them for that and do not save your address book.
              </li>
              <li>
                <strong>Voice:</strong> Push-to-talk clips on a ride pass through our
                server to the other riders and are not stored. Voice calls go directly
                between phones; our server only helps set them up.
              </li>
              <li>
                <strong>Document vault:</strong> Copies of your licence, registration,
                insurance or pollution certificate stay encrypted on your phone. We do not
                receive them. If you enter an expiry date, your phone reminds you before
                it runs out. These reminders are made on your phone.
              </li>
            </ul>
          </Subsection>
          <Subsection title="2.4 Information from third parties">
            <ul>
              <li>
                <strong>Social Sign-In:</strong> If you sign in with Google, we receive
                your name, email address, and profile picture from Google.
              </li>
              <li>
                <strong>Analytics Partners:</strong> Aggregated analytics data from
                PostHog for product improvement.
              </li>
              <li>
                <strong>Payment Processors:</strong> Transaction status and metadata from
                Dodo Payments (not card/bank details).
              </li>
            </ul>
          </Subsection>
        </Section>

        <Section title="3. How we use your information">
          <p>We use the information we collect to:</p>
          <ul>
            <li>Create and manage your account, and authenticate your identity.</li>
            <li>Provide, maintain, and improve the Platform and its features.</li>
            <li>Process payments and manage your paid Revvie plan.</li>
            <li>Enable ride tracking, club management, and social features.</li>
            <li>
              Keep your garage records, work out mileage and costs, and remind you when a
              service or part is due. You can turn off each reminder in the bike&apos;s
              garage.
            </li>
            <li>Detect possible crashes and send SOS alerts.</li>
            <li>Answer the questions you put to the AI assistant.</li>
            <li>Choose sponsored content that fits your area and bike.</li>
            <li>Facilitate peer-to-peer communication and Marketplace transactions.</li>
            <li>
              Send you notifications about rides, clubs, messages, and Platform updates
              you have opted into.
            </li>
            <li>Respond to your support requests and provide customer service.</li>
            <li>
              Monitor Platform safety, detect fraud, and enforce our Terms &amp;
              Conditions.
            </li>
            <li>
              Analyse usage patterns to improve performance and develop new features.
            </li>
            <li>Comply with applicable laws and legal obligations.</li>
            <li>
              Send marketing communications where you have given explicit consent (you can
              opt out at any time).
            </li>
          </ul>
        </Section>

        <Section title="4. Sharing of your information">
          <p>
            We do not sell your personal data. We may share your information in the
            following circumstances:
          </p>
          <Subsection title="4.1 With other users">
            <p>
              Your profile name, photo, bikes, riding history, and club memberships are
              visible to other Revvie users as per your privacy settings. Your live
              location is shown only to riders on a live ride with you, friends you let
              see you on the map and, during an SOS, your emergency contacts and anyone
              they pass the tracking link to. Your fuel log, service history, costs,
              receipts and reminders are shown only to you, apart from a cost you split
              with other riders. Photo files can be opened by anyone who has their exact
              link.
            </p>
          </Subsection>
          <Subsection title="4.2 With businesses you deal with">
            <p>
              When you book a service or get an event pass, the business or organiser sees
              your name and photo and what you booked, including the time, the bike you
              picked and any note. Advertisers see only totals such as views and taps,
              never who you are.
            </p>
          </Subsection>
          <Subsection title="4.3 With service providers">
            <p>These companies process data for us to run the Platform:</p>
            <ul>
              <li>
                Servers and databases: Render, Vercel (this website), Supabase and MongoDB
                Atlas.
              </li>
              <li>
                Photos, videos and encrypted backups: Cloudinary, Cloudflare and GitHub.
              </li>
              <li>
                Sign-in and email: Google (Google sign-in), Brevo (email) and APITxT (SMS
                sign-in codes).
              </li>
              <li>
                Push notifications: Expo and Google Firebase Cloud Messaging, and Apple
                for iPhone.
              </li>
              <li>
                Maps, place search, directions and weather: Google Maps, MapTiler,
                OpenStreetMap, Photon, OSRM and Open-Meteo or OpenWeatherMap receive the
                coordinates or search words needed to answer, often straight from your
                phone. Google also helps two phones connect for a voice call.
              </li>
              <li>AI assistant: the providers named in section 7.</li>
              <li>Payment processing: Dodo Payments.</li>
              <li>Analytics and crash reporting: PostHog and Sentry.</li>
              <li>
                Website: Google Forms (beta invite requests) and Pinwren (the feedback
                button, when shown, which gets your name and email if you are signed in).
              </li>
            </ul>
          </Subsection>
          <Subsection title="4.4 For legal reasons">
            <p>
              We may disclose your information if required to do so by law, court order,
              or governmental authority, or if we believe disclosure is necessary to
              protect the rights, property, or safety of XRide Labs, our users, or the
              public. This includes reporting child sexual abuse material to the
              authorities, as set out in our{' '}
              <Link href="/child-safety">child safety standards</Link>.
            </p>
          </Subsection>
          <Subsection title="4.5 Business transfers">
            <p>
              In the event of a merger, acquisition, or sale of assets, your information
              may be transferred to the acquiring entity, subject to the same privacy
              protections.
            </p>
          </Subsection>
        </Section>

        <Section title="5. Location data">
          <p>
            Revvie uses precise location for ride recording, live sharing, navigation,
            crash detection, SOS and your fill-up map, and your approximate area for
            nearby clubs, rides, events, the marketplace, weather and sponsored content.
            It asks for your permission first.
          </p>
          <p>
            Revvie collects location data to record your rides, show you live to your ride
            group, detect crashes and share your position in an SOS, even when the app is
            closed or not in use. A notification shows the whole time, and tracking stops
            when the ride or the SOS ends. Outside rides and SOS it does not collect your
            location in the background. Some versions can ask for &quot;Allow all the
            time&quot;. You can refuse it, and on Android rides and SOS still work without
            it.
          </p>
          <p>
            Rides you record are stored on our servers for your ride history and
            statistics, for the time set out under data retention below. You may revoke
            location permissions at any time through your device settings, though doing so
            will disable ride tracking features.
          </p>
        </Section>

        <Section title="6. SOS and crash alerts">
          <p>
            When you press SOS, or Revvie detects a possible crash or fall and you do not
            cancel the countdown, we record the alert with your location and do the
            following:
          </p>
          <ul>
            <li>
              Riders on the same ride, and emergency contacts who use Revvie, receive an
              app alert with your name, location, battery level and message; your
              emergency contacts also get your phone number if your account has one. It
              can appear over other apps and sound through Do Not Disturb, depending on
              their phone settings.
            </li>
            <li>
              The alert carries a live-tracking link. Anyone who has it can see your first
              name, position, speed and battery until 6 hours after the SOS ends.
            </li>
            <li>
              Some versions of the app can text your emergency contacts automatically. If
              you switch that on, your phone sends a message from your own SIM to each of
              them with your name, your location and, where available, the tracking link.
              Your mobile operator may charge for these messages. Otherwise, Revvie can
              open your messaging app with the message written, for you to send.
            </li>
            <li>
              If you use an old version of the app that cannot text them (older than
              1.1.49), we email your emergency contacts who have an email address saved.
            </li>
            <li>
              If you switch on automatic calling, your phone calls your first emergency
              contact. Calls you start from an SOS screen are dialled directly.
            </li>
          </ul>
          <p>
            Crash detection reads your phone&apos;s motion sensors and location while it
            is running, including with the screen off during a ride. The permissions to
            send texts, place calls and see whether you are on a call are used only for
            these safety features. Showing over other apps is used for safety alerts and,
            if you turn it on, the floating ride panel. You can withdraw any of them in
            your device settings. We do not read your messages or call history. Please add
            someone as an emergency contact only if they have agreed to receive these
            alerts.
          </p>
        </Section>

        <Section title="7. AI assistant">
          <p>
            The AI assistant is optional. When you ask it something, your question, the
            recent conversation and the details it looks up from your account (such as
            your profile, bikes, odometer reading, average mileage, due service reminders
            and rides) are sent to an AI model provider: OpenRouter and the model
            companies it uses, such as NVIDIA. If you add your own AI key, they go to that
            provider instead. When it searches the web or looks up a vehicle, the search
            words go to our search service and the search engines it uses, such as Brave,
            DuckDuckGo or Tavily.
          </p>
          <p>
            The chat history stays on your phone. Our servers keep a record of changes it
            offers to make for you, so you can approve them. These providers handle what
            they receive under their own terms, so leave out anything you would not want
            shared.
          </p>
        </Section>

        <Section title="8. Sponsored content">
          <p>
            Businesses can pay to promote themselves in Revvie, and those placements are
            marked Sponsored. To choose what to show you we use your approximate location
            (to about 1 km), your bike types and your interests. We do not use ad networks
            or your advertising ID. You can hide or report any ad.
          </p>
        </Section>

        <Section title="9. Cookies and tracking technologies">
          <p>
            Our website uses cookies and similar browser storage to keep you signed in and
            to remember your preferences:
          </p>
          <ul>
            <li>
              <strong>Essential Cookies:</strong> Required for authentication and core
              website functionality. Cannot be disabled.
            </li>
            <li>
              <strong>Preference Cookies:</strong> Remember your settings and preferences
              for a better experience, including the area you browse in the marketplace
              (its name, radius and approximate coordinates).
            </li>
          </ul>
          <p>
            We do not use advertising or analytics cookies. To find and fix problems, the
            website may record errors with Sentry, including a replay of some visits with
            text and images masked. You can manage cookies through your browser settings.
            Note that disabling certain cookies may affect website functionality.
          </p>
        </Section>

        <Section title="10. Data retention">
          <p>
            We keep your data for as long as your account is active, with these
            exceptions:
          </p>
          <ul>
            <li>
              Finished or cancelled rides, with their GPS tracks, are deleted about 30
              days later unless you save them permanently. If a ride was counted towards a
              bike&apos;s odometer, its distance, date, ride reference and the bike you
              chose stay in your garage after the ride is deleted.
            </li>
            <li>
              Garage records stay until you delete them, the bike or your account.
              Removing a bike deletes its fuel log, service history and reminders, but
              money you logged stays in Expenses, with any receipt attached to it.
            </li>
            <li>
              Deleting a fuel, service or cost entry or an expense, removing a bike, or
              replacing a receipt or photo on an entry also removes the old receipt and
              photo files from our media storage. A file stays if another record still
              uses it, if it is an older upload we cannot match to you, or if the removal
              fails. New receipt and service photo uploads that are never saved on an
              entry are removed after about 30 days.
            </li>
            <li>
              Deleting a post, listing or ride, or changing a profile, club or business
              picture, can leave the old file in storage. Write to us to have it removed.
            </li>
            <li>
              Chat messages clear on each chat&apos;s timer: after 24 hours unless someone
              there chose 1 week or 30 days. With disappearing messages off, they stay
              until deleted.
            </li>
            <li>A live SOS tracking link stops working 6 hours after the SOS ends.</li>
            <li>Encrypted database backups are kept for up to 9 weeks.</li>
          </ul>
          <p>
            You can delete your account in the app, on our{' '}
            <Link href="/delete-account">delete your account</Link> page, or by asking us.
            Your account data is then removed from our database at once. Chat messages,
            uploaded photos, videos, receipts and service photos, safety records, payment
            records held by Dodo Payments and backups are treated differently; that page
            says how long each one stays and how to have it removed. We may also keep data
            needed for legal proceedings until they are resolved.
          </p>
        </Section>

        <Section title="11. Security">
          <p>
            We implement industry-standard technical and organisational security measures
            to protect your personal data against unauthorised access, loss, misuse, or
            alteration. These include:
          </p>
          <ul>
            <li>Encryption of data in transit (HTTPS).</li>
            <li>Staff sign-in credentials stored only in hashed form.</li>
            <li>Role-based access controls on our admin tools.</li>
          </ul>
          <p>
            No method of transmission over the internet or electronic storage is 100%
            secure. While we strive to protect your data, we cannot guarantee absolute
            security. In the event of a data breach affecting your rights, we will notify
            you as required by applicable law.
          </p>
        </Section>

        <Section title="12. Your rights under DPDPA 2023">
          <p>
            Under India&apos;s Digital Personal Data Protection Act, 2023, you have the
            following rights:
          </p>
          <ul>
            <li>
              <strong>Right of Access:</strong> Request a copy of the personal data we
              hold about you.
            </li>
            <li>
              <strong>Right to Correction:</strong> Request correction of inaccurate or
              incomplete personal data.
            </li>
            <li>
              <strong>Right to Erasure:</strong> Request deletion of your personal data,
              subject to legal retention requirements.
            </li>
            <li>
              <strong>Right to Withdraw Consent:</strong> Withdraw consent for data
              processing at any time, without affecting the lawfulness of prior
              processing.
            </li>
            <li>
              <strong>Right to Grievance Redressal:</strong> Lodge a complaint about how
              your data is handled.
            </li>
            <li>
              <strong>Right to Nominate:</strong> Nominate another individual to exercise
              your rights in the event of your death or incapacity.
            </li>
          </ul>
          <p>
            In the app you can download your data (Settings, Privacy &amp; Social
            Settings, Export my data) and{' '}
            <Link href="/delete-account">delete your account</Link>. To exercise any of
            these rights, write to us at{' '}
            <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a>. We will respond
            to verifiable requests within 30 days.
          </p>
        </Section>

        <Section title="13. Children's privacy">
          <p>
            Revvie is only for people aged 18 and over. We do not knowingly collect
            personal information from anyone under 18. If we become aware that an account
            belongs to someone under 18, we remove it. If you believe a child is using
            Revvie, please contact us at{' '}
            <a href="mailto:hello@xride-labs.in">hello@xride-labs.in</a>. See also our{' '}
            <Link href="/child-safety">child safety standards</Link>.
          </p>
        </Section>

        <Section title="14. International data transfers">
          <p>
            Your data may be stored and processed in data centres outside India (including
            the United States, via our cloud infrastructure providers). When we transfer
            data internationally, we ensure appropriate safeguards are in place consistent
            with applicable Indian data protection law, including contractual clauses with
            our service providers.
          </p>
        </Section>

        <Section title="15. Third-party links and services">
          <p>
            Our Platform may contain links to third-party websites or integrate with
            third-party services (such as mapping, social sign-in, or payment processing).
            These third parties have their own privacy policies. We are not responsible
            for the privacy practices of third parties and encourage you to review their
            policies before providing them with any personal information.
          </p>
        </Section>

        <Section title="16. Changes to this Privacy Policy">
          <p>
            We may update this Privacy Policy periodically to reflect changes in our
            practices or applicable law. We will notify you of material changes by
            updating the &quot;Last updated&quot; date and, where required by law, by
            providing more prominent notice (such as an in-app notification). Your
            continued use of the Platform after the effective date of any changes
            constitutes your acceptance of the updated policy.
          </p>
        </Section>

        <Section title="17. Grievance officer">
          <p>
            Complaints about how your data is handled, or about anything else on the
            Platform, go to our complaints desk:
          </p>
          <GrievanceCallout />
        </Section>
      </div>
    </LegalLayout>
  )
}
