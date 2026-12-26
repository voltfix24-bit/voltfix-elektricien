import { createFileRoute } from "@tanstack/react-router";
import { LocationPage, locationHead } from "@/components/location-page";

export const Route = createFileRoute("/en-gb/electrician-diemen")({
  head: () => locationHead("/en-gb/electrician-diemen"),
  component: () => <LocationPage path="/en-gb/electrician-diemen" />,
});
