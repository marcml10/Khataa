import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'

const codeClass =
  'inline-flex rounded-[4px] bg-code px-2 py-1 font-mono text-[15px] leading-[1.35] text-heading'
const sectionColumnClass = 'flex-1 px-5 py-6 lg:p-8'
const sectionIconClass = 'mx-auto mb-4 size-[22px] lg:mx-0'
const sectionHeadingClass =
  'mt-0 mb-2 font-sans text-[20px] leading-[1.18] font-medium tracking-[-0.24px] text-heading lg:text-[24px]'
const linkListClass =
  'mt-5 mb-0 flex list-none flex-wrap justify-center gap-2 p-0 lg:mt-8 lg:flex-nowrap lg:justify-start'
const linkItemClass = 'flex-[1_1_calc(50%-8px)] lg:flex-none'
const linkCardClass =
  'box-border flex w-full items-center justify-center gap-2 rounded-[6px] bg-social px-3 py-1.5 text-[16px] text-heading no-underline transition-shadow duration-300 hover:shadow-card lg:w-auto lg:justify-start'

const docLinks = [
  {
    href: 'https://vite.dev/',
    label: 'Explore Vite',
    icon: viteLogo,
    iconClass: 'h-[18px] w-auto',
  },
  {
    href: 'https://react.dev/',
    label: 'Learn more',
    icon: reactLogo,
    iconClass: 'size-[18px]',
  },
] as const

const socialLinks = [
  {
    href: 'https://github.com/vitejs/vite',
    label: 'GitHub',
    iconId: 'github-icon',
  },
  {
    href: 'https://chat.vite.dev/',
    label: 'Discord',
    iconId: 'discord-icon',
  },
  {
    href: 'https://x.com/vite_js',
    label: 'X.com',
    iconId: 'x-icon',
  },
  {
    href: 'https://bsky.app/profile/vite.dev',
    label: 'Bluesky',
    iconId: 'bluesky-icon',
  },
] as const

function TickDivider() {
  return (
    <div className="relative w-full before:absolute before:-top-[4.5px] before:left-0 before:border-[5px] before:border-transparent before:border-l-edge before:content-[''] after:absolute after:-top-[4.5px] after:right-0 after:border-[5px] after:border-transparent after:border-r-edge after:content-['']" />
  )
}

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <section
        id="center"
        className="flex grow flex-col items-center justify-center gap-[18px] px-5 pt-8 pb-6 lg:gap-[25px] lg:p-0"
      >
        <div className="relative">
          <img
            src={heroImg}
            className="relative inset-x-0 z-0 mx-auto w-[170px]"
            width="170"
            height="179"
            alt=""
          />
          <img
            src={reactLogo}
            className="absolute inset-x-0 top-[34px] z-1 mx-auto h-[28px] w-auto transform-[perspective(2000px)_rotateZ(300deg)_rotateX(44deg)_rotateY(39deg)_scale(1.4)]"
            alt="React logo"
          />
          <img
            src={viteLogo}
            className="absolute inset-x-0 top-[107px] z-0 mx-auto h-[26px] w-auto transform-[perspective(2000px)_rotateZ(300deg)_rotateX(40deg)_rotateY(39deg)_scale(0.8)]"
            alt="Vite logo"
          />
        </div>
        <div>
          <h1 className="my-5 font-sans text-[36px] font-medium tracking-[-1.68px] text-heading lg:my-8 lg:text-[56px]">
            Get started
          </h1>
          <p className="m-0">
            Edit <code className={codeClass}>src/App.tsx</code> and save to test{' '}
            <code className={codeClass}>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className="mb-6 inline-flex rounded-[5px] border-2 border-transparent bg-accent-soft px-[10px] py-[5px] font-mono text-[16px] text-accent transition-[border-color] duration-300 hover:border-accent-edge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <TickDivider />

      <section
        id="next-steps"
        className="flex flex-col border-t border-edge text-center lg:flex-row lg:text-left"
      >
        <div
          id="docs"
          className={`${sectionColumnClass} border-b border-edge lg:border-r lg:border-b-0`}
        >
          <svg
            className={sectionIconClass}
            role="presentation"
            aria-hidden="true"
          >
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2 className={sectionHeadingClass}>Documentation</h2>
          <p className="m-0">Your questions, answered</p>
          <ul className={linkListClass}>
            {docLinks.map(({ href, label, icon, iconClass }) => (
              <li key={href} className={linkItemClass}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={linkCardClass}
                >
                  <img className={iconClass} src={icon} alt="" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div id="social" className={sectionColumnClass}>
          <svg
            className={sectionIconClass}
            role="presentation"
            aria-hidden="true"
          >
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2 className={sectionHeadingClass}>Connect with us</h2>
          <p className="m-0">Join the Vite community</p>
          <ul className={linkListClass}>
            {socialLinks.map(({ href, label, iconId }) => (
              <li key={href} className={linkItemClass}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={linkCardClass}
                >
                  <svg
                    className="size-[18px] dark:invert dark:brightness-200"
                    role="presentation"
                    aria-hidden="true"
                  >
                    <use href={`/icons.svg#${iconId}`}></use>
                  </svg>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <TickDivider />
      <section
        id="spacer"
        className="h-12 border-t border-edge lg:h-[88px]"
      ></section>
    </>
  )
}

export default App
