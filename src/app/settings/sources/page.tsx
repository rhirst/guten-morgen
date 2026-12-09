"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Bus, CalendarDays, CheckSquare, CloudSun, Images, Search, X } from "lucide-react"
import { BaseLayout } from "@/components/layouts/base-layout"
import { GoogleAuthorizationButton } from "@/components/google/GoogleAuthorizationButton"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCalendar } from "@/hooks/useCalendar"
import { useDashboardSettings } from "@/hooks/useDashboardSettings"
import { useTasks } from "@/hooks/useTasks"
import { useGoogleAuth } from "@/providers/GoogleAuthProvider"
import { DEFAULT_TASK_DAY_TIMEZONE } from "@/lib/google-dates"
import {
  enabledIdsFromToggles,
  initialSourceToggles,
  TASK_DAY_TIMEZONE_OPTIONS,
} from "@/services/settings"
import {
  searchWeatherCities,
  type WeatherLocation,
} from "@/services/weather"
import { signOut } from "@/lib/auth"

export default function SourcesSettings() {
  const { isAuthorized } = useGoogleAuth()
  const { settings, loading: settingsLoading, update } = useDashboardSettings()
  const calendar = useCalendar(settings?.enabled_calendar_ids)
  const tasks = useTasks(
    settings?.enabled_task_list_ids,
    settings?.task_day_timezone
  )

  const [calendarToggles, setCalendarToggles] = useState<Record<string, boolean>>(
    {}
  )
  const [taskListToggles, setTaskListToggles] = useState<Record<string, boolean>>(
    {}
  )
  const [taskDayTimezone, setTaskDayTimezone] = useState(DEFAULT_TASK_DAY_TIMEZONE)
  const [icloudSharedAlbumUrl, setIcloudSharedAlbumUrl] = useState("")
  const [weatherLocation, setWeatherLocation] = useState<WeatherLocation | null>(null)
  const [cityQuery, setCityQuery] = useState("")
  const [cityResults, setCityResults] = useState<WeatherLocation[]>([])
  const [searchingCity, setSearchingCity] = useState(false)
  const [citySearchError, setCitySearchError] = useState<string | null>(null)
  const [showBusSchedule, setShowBusSchedule] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (settingsLoading || calendar.loading) {
      return
    }

    setCalendarToggles(
      initialSourceToggles(
        calendar.calendars.map((item) => item.id),
        settings?.enabled_calendar_ids
      )
    )
  }, [
    calendar.calendars,
    calendar.loading,
    settings?.enabled_calendar_ids,
    settingsLoading,
  ])

  useEffect(() => {
    if (settingsLoading || tasks.loading) {
      return
    }

    setTaskListToggles(
      initialSourceToggles(
        tasks.taskLists.map((item) => item.id),
        settings?.enabled_task_list_ids
      )
    )
  }, [
    settings?.enabled_task_list_ids,
    settingsLoading,
    tasks.loading,
    tasks.taskLists,
  ])

  useEffect(() => {
    if (settingsLoading || !settings) {
      return
    }

    setTaskDayTimezone(settings.task_day_timezone)
    setIcloudSharedAlbumUrl(settings.icloud_shared_album_url ?? "")
    setShowBusSchedule(Boolean(settings.show_bus_schedule))
    if (
      settings.weather_city &&
      settings.weather_latitude != null &&
      settings.weather_longitude != null
    ) {
      setWeatherLocation({
        name: settings.weather_city,
        latitude: settings.weather_latitude,
        longitude: settings.weather_longitude,
      })
    } else {
      setWeatherLocation(null)
    }
  }, [settings, settingsLoading])

  async function handleCitySearch() {
    const trimmed = cityQuery.trim()
    if (!trimmed) {
      setCityResults([])
      setCitySearchError(null)
      return
    }

    setSearchingCity(true)
    setCitySearchError(null)
    try {
      const results = await searchWeatherCities(trimmed)
      setCityResults(results)
      if (results.length === 0) {
        setCitySearchError("No matching cities found.")
      }
    } catch (err) {
      setCityResults([])
      setCitySearchError(
        err instanceof Error ? err.message : "Could not search for cities"
      )
    } finally {
      setSearchingCity(false)
    }
  }

  async function handleSave() {
    setSaving(true)

    try {
      const patch: Parameters<typeof update>[0] = {
        icloud_shared_album_url: icloudSharedAlbumUrl.trim() || null,
        weather_city: weatherLocation?.name ?? null,
        weather_latitude: weatherLocation?.latitude ?? null,
        weather_longitude: weatherLocation?.longitude ?? null,
        show_bus_schedule: showBusSchedule,
      }

      if (isAuthorized) {
        patch.enabled_calendar_ids = enabledIdsFromToggles(calendarToggles)
        patch.enabled_task_list_ids = enabledIdsFromToggles(taskListToggles)
        patch.task_day_timezone = taskDayTimezone
      }

      await update(patch)
      toast.success("Sources saved")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save sources"
      )
    } finally {
      setSaving(false)
    }
  }

  const googleLoading = calendar.loading || tasks.loading
  const googleError = calendar.error ?? tasks.error
  const timezoneOptions = TASK_DAY_TIMEZONE_OPTIONS.includes(
    taskDayTimezone as (typeof TASK_DAY_TIMEZONE_OPTIONS)[number]
  )
    ? [...TASK_DAY_TIMEZONE_OPTIONS]
    : [taskDayTimezone, ...TASK_DAY_TIMEZONE_OPTIONS]

  return (
    <BaseLayout>
      <div className="space-y-6 px-4 lg:px-6">
        <div>
          <h1 className="text-3xl font-bold">Sources</h1>
          <p className="text-muted-foreground">
            Choose which Google calendars and task lists appear on your morning
            dashboard.
          </p>
        </div>

        {!isAuthorized ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Connect Google</CardTitle>
              <CardDescription>
                Authorize Calendar and Tasks access to manage what shows on the
                dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GoogleAuthorizationButton />
            </CardContent>
          </Card>
        ) : (
          <div>
            <p>You are authorized</p>
            <Button onClick={() => {
              signOut()
            }}>
              Sign out
            </Button>
          </div>
        )}

        {isAuthorized && (settingsLoading || googleLoading) && (
          <LoadingSpinner />
        )}

        {isAuthorized && googleError && !googleLoading && (
          <p className="text-sm text-destructive">{googleError.message}</p>
        )}

        {!settingsLoading && settings && (
          <div className="max-w-lg space-y-6">
            {isAuthorized && !googleLoading && !googleError && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CalendarDays className="size-4" />
                      Calendars
                    </CardTitle>
                    <CardDescription>
                      Events from enabled calendars show in Today’s agenda.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {calendar.calendars.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No calendars found on this Google account.
                      </p>
                    ) : (
                      calendar.calendars.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor:
                                  item.backgroundColor ?? "var(--primary)",
                              }}
                            />
                            <Label
                              htmlFor={`cal-${item.id}`}
                              className="truncate font-normal cursor-pointer"
                            >
                              {item.summary}
                              {item.primary ? " (Primary)" : ""}
                            </Label>
                          </div>
                          <Switch
                            id={`cal-${item.id}`}
                            checked={calendarToggles[item.id] ?? true}
                            onCheckedChange={(checked) =>
                              setCalendarToggles((prev) => ({
                                ...prev,
                                [item.id]: checked,
                              }))
                            }
                          />
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckSquare className="size-4" />
                      Task lists
                    </CardTitle>
                    <CardDescription>
                      Open tasks from enabled lists show in the Tasks card.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {tasks.taskLists.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No task lists found on this Google account.
                      </p>
                    ) : (
                      tasks.taskLists.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4"
                        >
                          <Label
                            htmlFor={`list-${item.id}`}
                            className="truncate font-normal cursor-pointer"
                          >
                            {item.title}
                          </Label>
                          <Switch
                            id={`list-${item.id}`}
                            checked={taskListToggles[item.id] ?? true}
                            onCheckedChange={(checked) =>
                              setTaskListToggles((prev) => ({
                                ...prev,
                                [item.id]: checked,
                              }))
                            }
                          />
                        </div>
                      ))
                    )}

                    <div className="space-y-2 border-t pt-4">
                      <Label htmlFor="task-day-timezone">Task day timezone</Label>
                      <Select
                        value={taskDayTimezone}
                        onValueChange={setTaskDayTimezone}
                      >
                        <SelectTrigger
                          id="task-day-timezone"
                          className="w-full cursor-pointer"
                        >
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          {timezoneOptions.map((zone) => (
                            <SelectItem key={zone} value={zone}>
                              {zone.replaceAll("_", " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Task day resets at 4:00 AM in this timezone. Incomplete
                        today/overdue/undated tasks and completions since that
                        reset appear on the dashboard.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CloudSun className="size-4" />
                  Weather location
                </CardTitle>
                <CardDescription>
                  Choose the city used for the dashboard weather forecast. Leave
                  unset to use your browser’s location.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {weatherLocation ? (
                  <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                    <span className="truncate font-medium">
                      {weatherLocation.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 shrink-0 cursor-pointer"
                      onClick={() => {
                        setWeatherLocation(null)
                        setCityResults([])
                        setCitySearchError(null)
                      }}
                      aria-label="Clear weather city"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Using automatic location (browser geolocation, fallback: Chicago).
                  </p>
                )}

                <div className="space-y-2">
                  <Label htmlFor="weather-city-search">Search city</Label>
                  <div className="flex gap-2">
                    <Input
                      id="weather-city-search"
                      type="text"
                      placeholder="e.g. Chicago, Austin, London"
                      value={cityQuery}
                      onChange={(event) => setCityQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault()
                          void handleCitySearch()
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="cursor-pointer shrink-0"
                      disabled={searchingCity || !cityQuery.trim()}
                      onClick={() => void handleCitySearch()}
                    >
                      <Search className="size-4" />
                      {searchingCity ? "Searching…" : "Search"}
                    </Button>
                  </div>
                </div>

                {citySearchError && (
                  <p className="text-xs text-destructive">{citySearchError}</p>
                )}

                {cityResults.length > 0 && (
                  <ul className="divide-y rounded-md border">
                    {cityResults.map((result) => (
                      <li key={`${result.name}-${result.latitude}-${result.longitude}`}>
                        <button
                          type="button"
                          className="hover:bg-muted/60 w-full cursor-pointer px-3 py-2 text-left text-sm transition-colors"
                          onClick={() => {
                            setWeatherLocation(result)
                            setCityQuery("")
                            setCityResults([])
                            setCitySearchError(null)
                          }}
                        >
                          {result.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bus className="size-4" />
                  Bus schedule
                </CardTitle>
                <CardDescription>
                  Show live CTA bus arrival times on the dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between gap-4">
                  <Label
                    htmlFor="show-bus-schedule"
                    className="font-normal cursor-pointer"
                  >
                    Display bus schedule
                  </Label>
                  <Switch
                    id="show-bus-schedule"
                    checked={showBusSchedule}
                    onCheckedChange={setShowBusSchedule}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Images className="size-4" />
                  Photo slideshow
                </CardTitle>
                <CardDescription>
                  Paste a public iCloud shared album link for the dashboard
                  slideshow.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Label htmlFor="icloud-shared-album-url">
                  iCloud shared album URL
                </Label>
                <Input
                  id="icloud-shared-album-url"
                  type="url"
                  placeholder="https://www.icloud.com/sharedalbum/#…"
                  value={icloudSharedAlbumUrl}
                  onChange={(event) =>
                    setIcloudSharedAlbumUrl(event.target.value)
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Use a public Shared Album link from the Photos app. Leave
                  blank to hide the slideshow.
                </p>
              </CardContent>
            </Card>

            <Button
              type="button"
              className="cursor-pointer"
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? "Saving…" : "Save sources"}
            </Button>
          </div>
        )}
      </div>
    </BaseLayout>
  )
}
