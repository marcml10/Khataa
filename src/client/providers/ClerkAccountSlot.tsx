import { UserButton, useUser } from '@clerk/react'

export default function ClerkAccountSlot() {
  const { user } = useUser()
  const name = user?.fullName || user?.firstName || 'Alex Morgan'
  const email = user?.primaryEmailAddress?.emailAddress || 'Signed in'

  return (
    <div className="account-row">
      <UserButton />
      <span>
        <b>{name}</b>
        <small>{email}</small>
      </span>
    </div>
  )
}
