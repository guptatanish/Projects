import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from './Accordion';

type AccordionStoryArgs = React.ComponentProps<typeof Accordion> & {
  triggerBg?: string;
  contentBg?: string;
};

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const ShieldIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const CreditCardIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="14" x="2" y="5" rx="2" />
    <line x1="2" x2="22" y1="10" y2="10" />
  </svg>
);

const meta: Meta<AccordionStoryArgs> = {
  title: 'Components/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['single', 'multiple'],
    },
    variant: {
      control: 'select',
      options: ['default', 'separated', 'flush'],
    },
    collapsible: { control: 'boolean' },
    triggerBg: {
      control: 'color',
      description: 'Optional custom background color for accordion triggers',
    },
    contentBg: {
      control: 'color',
      description: 'Optional custom background color for accordion content panels',
    },
  },
};

export default meta;
type Story = StoryObj<AccordionStoryArgs>;

export const Default: Story = {
  args: {
    type: 'single',
    variant: 'default',
    collapsible: true,
  },
  render: (args) => (
    <div className="max-w-xl w-full">
      <Accordion
        type={args.type}
        variant={args.variant}
        collapsible={args.collapsible}
        defaultValue="item-1"
      >
        <AccordionItem value="item-1">
          <AccordionTrigger
            triggerBg={args.triggerBg}
            leadingIcon={<UserIcon />}
            subtitle="Manage your display name, email, and workspace profile"
          >
            Personal Information
          </AccordionTrigger>
          <AccordionContent contentBg={args.contentBg}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label style={{ color: '#3f3f46' }} className="text-xs font-medium">
                  Full Name
                </label>
                <input
                  type="text"
                  defaultValue="Aarav Sharma"
                  style={{
                    padding: '9px 12px',
                    backgroundColor: '#ffffff',
                    borderColor: '#d4d4d8',
                    color: '#09090b',
                  }}
                  className="w-full rounded-lg border text-sm outline-none transition focus:border-zinc-900"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label style={{ color: '#3f3f46' }} className="text-xs font-medium">
                  Work Email
                </label>
                <input
                  type="email"
                  defaultValue="aarav@enterprise.dev"
                  style={{
                    padding: '9px 12px',
                    backgroundColor: '#ffffff',
                    borderColor: '#d4d4d8',
                    color: '#09090b',
                  }}
                  className="w-full rounded-lg border text-sm outline-none transition focus:border-zinc-900"
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-2">
          <AccordionTrigger
            triggerBg={args.triggerBg}
            leadingIcon={<ShieldIcon />}
            subtitle="Two-factor authentication, SSO, and active sessions"
            badge={
              <span
                style={{
                  backgroundColor: '#ecfdf5',
                  color: '#047857',
                  borderColor: '#a7f3d0',
                }}
                className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
              >
                Protected
              </span>
            }
          >
            Security &amp; Access
          </AccordionTrigger>
          <AccordionContent contentBg={args.contentBg}>
            Hardware passkeys and SAML SSO are enforced across your organization. All active
            sessions automatically expire after 14 days of inactivity.
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-3">
          <AccordionTrigger
            triggerBg={args.triggerBg}
            leadingIcon={<CreditCardIcon />}
            subtitle="Invoices, seat usage, and enterprise plan details"
          >
            Billing &amp; Usage
          </AccordionTrigger>
          <AccordionContent contentBg={args.contentBg}>
            You are on the Enterprise Annual plan with 42 of 50 active seats assigned. Your next
            consolidated invoice will be generated on the 1st of next month.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
};

export const SeparatedVariant: Story = {
  render: () => (
    <div className="max-w-xl w-full">
      <Accordion type="single" variant="separated" collapsible defaultValue="item-1">
        <AccordionItem value="item-1">
          <AccordionTrigger subtitle="Role-based permissions and workspace invitations">
            Team &amp; Permissions
          </AccordionTrigger>
          <AccordionContent>
            Assign granular Viewer, Editor, or Admin roles at the project level. Audit logs track
            every permission change with full actor timestamps.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger subtitle="Webhooks, API keys, and rate-limit quotas">
            Developer API
          </AccordionTrigger>
          <AccordionContent>
            Generate scoped bearer tokens with automatic 90-day rotation reminders and real-time
            webhook delivery inspection.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3" disabled>
          <AccordionTrigger subtitle="Available on Dedicated Cloud tier">
            Custom Data Residency (Disabled)
          </AccordionTrigger>
          <AccordionContent>Pin data storage to specific geographic regions.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
};

export const FlushVariant: Story = {
  render: () => (
    <div className="max-w-xl w-full">
      <Accordion type="multiple" variant="flush" defaultValue={['item-1']}>
        <AccordionItem value="item-1">
          <AccordionTrigger>How is enterprise-ui bundled for production?</AccordionTrigger>
          <AccordionContent>
            Vite Library Mode emits tree-shakeable ESM and CommonJS bundles alongside TypeScript
            declarations and extracted styles, keeping React 19 externalized as a peer dependency.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>Does it support keyboard navigation out of the box?</AccordionTrigger>
          <AccordionContent>
            Yes. Use Arrow Up, Arrow Down, Home, and End to move focus between enabled triggers,
            and Enter or Space to toggle panels.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>Can colors be overridden at runtime?</AccordionTrigger>
          <AccordionContent>
            Every customizable surface supports inline hex or CSS color props so arbitrary brand
            palettes never get stripped by Tailwind v4 JIT purging.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
};

export const ConfigurableColors: Story = {
  render: () => (
    <div className="max-w-xl w-full">
      <Accordion type="single" variant="separated" collapsible defaultValue="item-1">
        <AccordionItem value="item-1" style={{ borderColor: '#c7d2fe' }}>
          <AccordionTrigger triggerBg="#eef2ff" style={{ color: '#1e1b4b' }}>
            Indigo Accent Panel
          </AccordionTrigger>
          <AccordionContent contentBg="#f5f7ff" style={{ color: '#312e81' }}>
            Custom hex surface colors bypass Tailwind v4 JIT purging and stay crisp across light
            and dark hosts.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2" style={{ borderColor: '#a7f3d0' }}>
          <AccordionTrigger triggerBg="#ecfdf5" style={{ color: '#064e3b' }}>
            Emerald Accent Panel
          </AccordionTrigger>
          <AccordionContent contentBg="#f0fdf9" style={{ color: '#065f46' }}>
            Ideal for highlighted onboarding checklists, status callouts, or brand-tinted sections.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
};

export const DarkModeDocs: Story = {
  render: () => (
    <div
      style={{ backgroundColor: '#09090b', borderColor: '#27272a' }}
      className="dark border text-zinc-100 p-8 rounded-2xl flex flex-col gap-10 w-full max-w-2xl"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Default Surface — Dark Mode
          </span>
          <span className="text-[11px] font-mono text-zinc-500">variant=&quot;default&quot;</span>
        </div>

        <Accordion type="single" variant="default" collapsible defaultValue="item-1">
          <AccordionItem value="item-1">
            <AccordionTrigger
              leadingIcon={<UserIcon />}
              subtitle="Profile details synced across your organization"
            >
              Personal Information
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label style={{ color: '#e4e4e7' }} className="text-xs font-medium">
                    Full Name
                  </label>
                  <input
                    type="text"
                    defaultValue="Aarav Sharma"
                    style={{
                      padding: '9px 12px',
                      backgroundColor: '#09090b',
                      borderColor: '#27272a',
                      color: '#fafafa',
                    }}
                    className="w-full rounded-lg border text-sm outline-none focus:border-zinc-500"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label style={{ color: '#e4e4e7' }} className="text-xs font-medium">
                    Role
                  </label>
                  <input
                    type="text"
                    defaultValue="Principal Engineer"
                    style={{
                      padding: '9px 12px',
                      backgroundColor: '#09090b',
                      borderColor: '#27272a',
                      color: '#fafafa',
                    }}
                    className="w-full rounded-lg border text-sm outline-none focus:border-zinc-500"
                  />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2">
            <AccordionTrigger
              leadingIcon={<ShieldIcon />}
              subtitle="Passkeys, hardware keys, and session policies"
              badge={
                <span
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    color: '#34d399',
                    borderColor: 'rgba(16, 185, 129, 0.25)',
                  }}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-full border"
                >
                  Active
                </span>
              }
            >
              Security Settings
            </AccordionTrigger>
            <AccordionContent>
              Enforce hardware-backed 2FA and review active OAuth tokens across connected services.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Separated Cards — Dark Mode
          </span>
          <span className="text-[11px] font-mono text-zinc-500">variant=&quot;separated&quot;</span>
        </div>

        <Accordion type="single" variant="separated" collapsible defaultValue="sep-1">
          <AccordionItem value="sep-1">
            <AccordionTrigger
              leadingIcon={<CreditCardIcon />}
              subtitle="Monthly usage breakdown and seat allocation"
            >
              Enterprise Subscription
            </AccordionTrigger>
            <AccordionContent>
              Zero-downtime scaling with priority SLA support and dedicated SSO integration.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="sep-2">
            <AccordionTrigger subtitle="Automated alerts for latency spikes and audit events">
              Notification Rules
            </AccordionTrigger>
            <AccordionContent>
              Route real-time security and deployment alerts to Slack, PagerDuty, or custom
              webhooks.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  ),
};
