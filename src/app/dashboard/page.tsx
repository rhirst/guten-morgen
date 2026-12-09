import { useNavigate } from "react-router-dom"
import { BaseLayout } from "@/components/layouts/base-layout"
import { useCalendar } from "@/hooks/useCalendar"
import { useDashboardSettings } from "@/hooks/useDashboardSettings"
import { useTasks } from "@/hooks/useTasks"
import { useGoogleAuth } from "@/providers/GoogleAuthProvider"
import { LiveClock } from "@/app/dashboard/components/live-clock"
import { TasksCard } from "@/app/dashboard/components/tasks-card"
import { WeatherCard } from "@/app/dashboard/components/weather-card"
import { BusTimesCard } from "@/app/dashboard/components/bus-times-card"
import { WeekAgenda } from "@/app/dashboard/components/week-agenda"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { DEFAULT_TASK_DAY_TIMEZONE } from "@/lib/google-dates"
import SmartDisplayPhotos from "@/app/dashboard/components/image-slideshow"
import { cn } from "@/lib/utils"

export default function Page() {
  const navigate = useNavigate()
  const { settings } = useDashboardSettings()
  const { isAuthorized } = useGoogleAuth()
  const calendar = useCalendar(settings?.enabled_calendar_ids)
  const taskDayTimezone =
    settings?.task_day_timezone ?? DEFAULT_TASK_DAY_TIMEZONE
  const tasks = useTasks(settings?.enabled_task_list_ids, taskDayTimezone)

  const now = new Date()
  const hasAlbum = Boolean(settings?.icloud_shared_album_url)
  const showBusSchedule = Boolean(settings?.show_bus_schedule)
  const hasRightColumn = hasAlbum || showBusSchedule

  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now)

  return (
    <BaseLayout hideFooter fillViewport>
      <div className="flex h-full min-h-0 w-full flex-1 flex-row gap-4 overflow-hidden px-4 pb-2">
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col gap-4",
            hasAlbum && "max-w-[70%]"
          )}
        >
          <header className="flex shrink-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <SidebarTrigger />
                <p className="text-sm text-muted-foreground">{dateLabel}</p>
              </div>
              <LiveClock clockFormat={settings?.clock_format ?? "12h"} />
            </div>
            <div className="flex w-full flex-col gap-4 sm:max-w-lg">
              <WeatherCard
                temperatureUnit={settings?.temperature_unit}
                clockFormat={settings?.clock_format ?? "12h"}
                weatherCity={settings?.weather_city}
                weatherLatitude={settings?.weather_latitude}
                weatherLongitude={settings?.weather_longitude}
              />
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-4">
            <WeekAgenda
              className="min-h-0 flex-shrink-1"
              events={calendar.events}
              loading={calendar.loading}
              error={calendar.error}
              isAuthorized={isAuthorized}
            />

            <TasksCard
              className="min-h-0 flex-1 flex-shrink-0"
              tasks={tasks.tasks}
              taskLists={tasks.visibleTaskLists}
              loading={tasks.loading}
              error={tasks.error}
              isAuthorized={isAuthorized}
              taskDayTimezone={taskDayTimezone}
              onToggleTaskCompleted={tasks.toggleTaskCompleted}
            />
          </div>
        </div>

        {hasRightColumn && (
          <div
            className={cn(
              "flex h-full min-h-0 shrink-0 flex-col gap-4",
              hasAlbum ? "w-[30%]" : "w-full max-w-sm"
            )}
          >
            {hasAlbum && (
              <div className="min-h-0 flex-1">
                <button
                  type="button"
                  onClick={() => navigate("/photos")}
                  aria-label="Open full-screen photos"
                  className="block h-full w-full cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <SmartDisplayPhotos />
                </button>
              </div>
            )}
            {showBusSchedule && <BusTimesCard />}
          </div>
        )}
      </div>
    </BaseLayout>
  )
}
