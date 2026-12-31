import { CONTACT_FORM_ID, CONTACT_HONEYPOT } from "@/lib/forms/schema";
import { telHref } from "@/lib/sites/links";
import { Icon, s, Section } from "./ui";

export type ContactFormProps = {
  heading: string;
  intro: string;
  askPhone: "yes" | "no";
  buttonLabel: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
};

export function ContactForm(props: ContactFormProps & { editing: boolean; formId: string }) {
  const id = `cf-${props.formId}`;
  const phone = s(props.phone);
  const email = s(props.email);
  const tel = telHref(phone);
  const details = [
    phone && { icon: "phone" as const, label: "Call us", value: phone, href: tel },
    email && { icon: "mail" as const, label: "Email", value: email, href: `mailto:${email}` },
    s(props.address) && { icon: "pin" as const, label: "Visit", value: s(props.address) },
    s(props.hours) && { icon: "clock" as const, label: "Hours", value: s(props.hours) },
  ].filter(Boolean) as { icon: "phone" | "mail" | "pin" | "clock"; label: string; value: string; href?: string }[];

  return (
    <Section id="contact">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">{s(props.heading)}</h2>
          {s(props.intro) && <p className="site-muted mt-4 text-lg">{s(props.intro)}</p>}
          {details.length > 0 && (
            <dl className="mt-8 space-y-5">
              {details.map((d) => (
                // dt and dd sit directly in their group, as a description list needs.
                <div key={d.label} className="relative min-h-11 pl-15">
                  <dt className="site-muted text-sm font-semibold">
                    <span aria-hidden="true" className="absolute left-0 top-0 flex size-11 items-center justify-center rounded-[var(--site-radius)] bg-[var(--site-tint)] site-accent">
                      <Icon name={d.icon} className="size-5" />
                    </span>
                    {d.label}
                  </dt>
                  <dd className="whitespace-pre-line font-semibold">{d.href ? <a href={d.href}>{d.value}</a> : d.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <form method="post" action="/api/public/forms" className="site-surface grid gap-5 p-6 shadow-sm sm:grid-cols-2 sm:p-8">
          {/* Hidden from people; bots that fill it in are ignored. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor={`${id}-hp`}>Leave this empty</label>
            <input id={`${id}-hp`} name={CONTACT_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <input type="hidden" name={CONTACT_FORM_ID} value={props.formId} />
          <div className={props.askPhone === "yes" ? "" : "sm:col-span-2"}>
            <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-semibold">Name</label>
            <input id={`${id}-name`} name="name" required maxLength={100} autoComplete="name" className="site-input" />
          </div>
          {props.askPhone === "yes" && (
            <div>
              <label htmlFor={`${id}-phone`} className="mb-1.5 block text-sm font-semibold">Phone <span className="site-muted font-normal">(optional)</span></label>
              <input id={`${id}-phone`} name="phone" type="tel" maxLength={40} autoComplete="tel" className="site-input" />
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-semibold">Email</label>
            <input id={`${id}-email`} name="email" type="email" required maxLength={254} autoComplete="email" className="site-input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-semibold">How can we help?</label>
            <textarea id={`${id}-message`} name="message" required maxLength={5000} rows={5} className="site-input resize-y" />
          </div>
          {/* The endpoint sends visitors back to #cf-{id}-sent or -error; :target shows the message. */}
          <p id={`${id}-sent`} role="status" className="hidden scroll-mt-24 rounded-[var(--site-radius)] bg-[var(--site-tint)] px-4 py-3 font-semibold target:block sm:col-span-2">
            Thanks! Your message has been sent. We&apos;ll be in touch soon.
          </p>
          <p id={`${id}-error`} role="alert" className="hidden scroll-mt-24 rounded-[var(--site-radius)] bg-red-50 px-4 py-3 font-semibold text-red-900 target:block sm:col-span-2">
            Sorry, your message couldn&apos;t be sent. Please check your details and try again in a few minutes, or contact us directly.
          </p>
          <div className="sm:col-span-2">
            <button type="submit" disabled={props.editing} className="site-btn site-btn-primary w-full sm:w-auto">
              {s(props.buttonLabel) || "Send message"}
            </button>
          </div>
        </form>
      </div>
    </Section>
  );
}
