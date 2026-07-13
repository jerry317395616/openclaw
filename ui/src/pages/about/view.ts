import { expectDefined } from "@openclaw/normalization-core";
import { html, nothing } from "lit";
import type { ControlUiBuildInfo } from "../../build-info.ts";
import { icons, type IconName } from "../../components/icons.ts";
import {
  canonicalLobsterLook,
  LOBSTER_PET_PALETTES,
  renderLobsterSvg,
} from "../../components/lobster-pet.ts";
import "../../components/tooltip.ts";
import { i18n, t } from "../../i18n/index.ts";
import { buildExternalLinkRel, EXTERNAL_LINK_TARGET } from "../../lib/external-link.ts";
import "../../styles/about.css";

export type AboutCommitCopyState = "idle" | "copying" | "copied" | "error";

export type AboutProps = {
  buildInfo: ControlUiBuildInfo;
  gatewayVersion: string | null;
  copyState: AboutCommitCopyState;
  onCopyCommit: () => void;
  clawdWaving: boolean;
  onPokeClawd: () => void;
};

const SHORT_COMMIT_LENGTH = 12;

// Docs-first where a docs page exists; GitHub/Discord match the native
// macOS/iOS About screens (AboutSettings.swift, SettingsProTabSections.swift).
const ABOUT_LINKS: ReadonlyArray<{ href: string; icon: IconName; label: () => string }> = [
  { href: "https://openclaw.ai", icon: "globe", label: () => t("aboutPage.linkWebsite") },
  { href: "https://docs.openclaw.ai", icon: "book", label: () => t("aboutPage.linkDocs") },
  {
    href: "https://github.com/openclaw/openclaw",
    icon: "github",
    label: () => t("aboutPage.linkGitHub"),
  },
  { href: "https://discord.gg/clawd", icon: "discord", label: () => t("aboutPage.linkDiscord") },
  {
    href: "https://docs.openclaw.ai/releases",
    icon: "scrollText",
    label: () => t("aboutPage.linkChangelog"),
  },
];

export function formatControlUiBuildDate(
  value: string | null,
  locales?: Intl.LocalesArgument,
): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat(locales, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function copyButtonLabel(state: AboutCommitCopyState): string {
  if (state === "copying") {
    return t("aboutPage.copyingCommit");
  }
  if (state === "copied") {
    return t("aboutPage.copiedCommit");
  }
  if (state === "error") {
    return t("aboutPage.copyCommitFailed");
  }
  return t("aboutPage.copyCommit");
}

function copyStatus(state: AboutCommitCopyState): string {
  return state === "copied"
    ? t("aboutPage.copiedCommit")
    : state === "error"
      ? t("aboutPage.copyCommitFailed")
      : "";
}

function renderCommit(props: AboutProps) {
  const commit = props.buildInfo.commit;
  if (!commit) {
    return html`<span class="about-build-strip__unavailable">${t("aboutPage.unavailable")}</span>`;
  }
  const label = copyButtonLabel(props.copyState);
  return html`
    <span class="about-build-strip__commit">
      <code dir="ltr" title=${commit}>${commit.slice(0, SHORT_COMMIT_LENGTH)}</code>
      <openclaw-tooltip .content=${label}>
        <button
          type="button"
          class="about-build-strip__copy ${props.copyState === "copied"
            ? "about-build-strip__copy--copied"
            : props.copyState === "error"
              ? "about-build-strip__copy--error"
              : ""}"
          aria-label=${label}
          aria-busy=${props.copyState === "copying" ? "true" : nothing}
          ?disabled=${props.copyState === "copying"}
          @click=${props.onCopyCommit}
        >
          <span aria-hidden="true">${props.copyState === "copied" ? icons.check : icons.copy}</span>
        </button>
      </openclaw-tooltip>
      <span class="about-sr-only" role="status" aria-live="polite"
        >${copyStatus(props.copyState)}</span
      >
    </span>
  `;
}

// The same canonical crimson Clawd as the chat welcome hero, rendered big.
// The poke button replays the claw wave; ambient motion lives in about.css.
function renderHero(props: AboutProps) {
  const palette =
    LOBSTER_PET_PALETTES.find((entry) => entry.id === "crimson") ??
    expectDefined(LOBSTER_PET_PALETTES[0], "about lobster palette");
  const look = canonicalLobsterLook(palette);
  return html`
    <section class="about-hero">
      <button
        type="button"
        class="about-hero__clawd ${props.clawdWaving ? "about-hero__clawd--wave" : ""}"
        style=${`--lob-shell:${look.palette.shell};--lob-claw:${look.palette.claw}`}
        aria-label=${t("aboutPage.waveHello")}
        @click=${props.onPokeClawd}
      >
        ${renderLobsterSvg(look)}
      </button>
      <h2 class="about-hero__name">${t("aboutPage.productName")}</h2>
      <p class="about-hero__tagline">${t("aboutPage.tagline")}</p>
      ${props.buildInfo.version
        ? html`<code class="about-hero__version" dir="ltr">v${props.buildInfo.version}</code>`
        : nothing}
      <nav class="about-hero__links" aria-label=${t("aboutPage.linksLabel")}>
        ${ABOUT_LINKS.map(
          (link) => html`
            <a
              class="about-hero__link"
              href=${link.href}
              target=${EXTERNAL_LINK_TARGET}
              rel=${buildExternalLinkRel()}
            >
              <span class="about-hero__link-icon" aria-hidden="true">${icons[link.icon]}</span>
              <span>${link.label()}</span>
            </a>
          `,
        )}
      </nav>
    </section>
  `;
}

export function renderAbout(props: AboutProps) {
  const buildDate = formatControlUiBuildDate(props.buildInfo.builtAt, i18n.getLocale());
  return html`
    <div class="about-page">
      ${renderHero(props)}

      <section class="card about-card" aria-labelledby="about-artifact-title">
        <div class="about-card__intro">
          <h2 id="about-artifact-title" class="card-title">${t("aboutPage.artifactTitle")}</h2>
          <p class="card-sub">${t("aboutPage.artifactSubtitle")}</p>
        </div>

        <dl
          class="about-build-strip ${props.buildInfo.branch
            ? "about-build-strip--with-branch"
            : ""}"
          role="group"
          aria-label=${t("aboutPage.artifactDetails")}
        >
          <div class="about-build-strip__item">
            <dt>${t("aboutPage.version")}</dt>
            <dd>
              ${props.buildInfo.version
                ? html`<code dir="ltr" title=${props.buildInfo.version}
                    >${props.buildInfo.version}</code
                  >`
                : html`<span class="about-build-strip__unavailable"
                    >${t("aboutPage.unavailable")}</span
                  >`}
            </dd>
          </div>
          <div class="about-build-strip__item">
            <dt>${t("aboutPage.commit")}</dt>
            <dd>${renderCommit(props)}</dd>
          </div>
          ${props.buildInfo.branch
            ? html`<div class="about-build-strip__item">
                <dt>${t("aboutPage.branch")}</dt>
                <dd>
                  <code dir="ltr" title=${props.buildInfo.branch}
                    >${props.buildInfo.branch}${props.buildInfo.dirty === true ? "*" : ""}</code
                  >
                </dd>
              </div>`
            : nothing}
          <div class="about-build-strip__item">
            <dt>${t("aboutPage.built")}</dt>
            <dd>
              ${buildDate && props.buildInfo.builtAt
                ? html`<time
                    dir="auto"
                    datetime=${props.buildInfo.builtAt}
                    title=${props.buildInfo.builtAt}
                    >${buildDate}</time
                  >`
                : html`<span class="about-build-strip__unavailable"
                    >${t("aboutPage.unavailable")}</span
                  >`}
            </dd>
          </div>
        </dl>

        <div class="about-gateway-row">
          <dl>
            <div>
              <dt>${t("aboutPage.gatewayVersion")}</dt>
              <dd>
                ${props.gatewayVersion
                  ? html`<code dir="ltr" title=${props.gatewayVersion}
                      >${props.gatewayVersion}</code
                    >`
                  : html`<span class="about-build-strip__unavailable"
                      >${t("aboutPage.unavailable")}</span
                    >`}
              </dd>
            </div>
          </dl>
          <p>${t("aboutPage.gatewayVersionHint")}</p>
        </div>
      </section>

      <p class="about-footer">${t("aboutPage.license")}</p>
    </div>
  `;
}
