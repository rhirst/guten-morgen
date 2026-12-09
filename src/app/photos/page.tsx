import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import SmartDisplayPhotos from "@/app/dashboard/components/image-slideshow"

export default function PhotoOnlyPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        navigate("/dashboard")
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [navigate])

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Return to dashboard"
      onClick={() => navigate("/dashboard")}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          navigate("/dashboard")
        }
      }}
      className="h-dvh w-screen cursor-pointer overflow-hidden bg-black focus:outline-none"
    >
      <SmartDisplayPhotos className="rounded-none" />
    </div>
  )
}
