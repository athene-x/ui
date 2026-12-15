import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@athene-x/ui/components/input-otp"

function SixSlots() {
  return (
    <InputOTPGroup>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <InputOTPSlot key={index} index={index} />
      ))}
    </InputOTPGroup>
  )
}

export function Sizes() {
  return (
    <div className="grid gap-3">
      <InputOTP maxLength={6} codeLabel="Verification code" defaultValue="123">
        <SixSlots />
      </InputOTP>
      <InputOTP
        maxLength={6}
        controlSize="lg"
        codeLabel="Verification code, large"
        defaultValue="123"
      >
        <SixSlots />
      </InputOTP>
    </div>
  )
}

export function WithCodeLabel() {
  return (
    <div className="grid gap-2">
      <p className="text-sm">Enter the code from your authenticator app.</p>
      <InputOTP maxLength={6} codeLabel="App code" inputMode="numeric">
        <SixSlots />
      </InputOTP>
    </div>
  )
}
