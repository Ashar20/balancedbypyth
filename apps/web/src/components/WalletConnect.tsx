'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { Button } from './ui/Button'
import { Wallet, LogOut, User } from 'lucide-react'
import { useEffect, useState } from 'react'

export function WalletConnect() {
  const { address, isConnected } = useAccount()
  const { connect, connectors, isPending } = useConnect()
  const { disconnect } = useDisconnect()
  const [mounted, setMounted] = useState(false)

  // Fix hydration mismatch by only rendering after client-side mount
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    // Return a placeholder that matches the server-side rendering
    return (
      <div className="flex items-center gap-2">
        <Button disabled className="flex items-center gap-2">
          <Wallet className="w-4 h-4" />
          Loading...
        </Button>
      </div>
    )
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
          <User className="w-4 h-4 text-green-600" />
          <span className="text-sm font-medium text-green-800">
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </span>
        </div>
        <Button
          onClick={() => disconnect()}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Disconnect
        </Button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      {connectors.map((connector) => (
        <Button
          key={connector.uid}
          onClick={() => connect({ connector })}
          disabled={isPending}
          className="flex items-center gap-2"
        >
          <Wallet className="w-4 h-4" />
          {connector.name === 'Injected' ? 'Browser Wallet' : connector.name}
        </Button>
      ))}
    </div>
  )
}
