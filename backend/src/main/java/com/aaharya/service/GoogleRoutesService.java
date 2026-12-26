package com.aaharya.service;

import com.aaharya.dto.response.ApiDtos.RouteEstimate;
import com.aaharya.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import java.math.BigDecimal;
import java.util.Map;

@Service
public class GoogleRoutesService {
  private static final String ROUTES_ENDPOINT = "https://routes.googleapis.com/directions/v2:computeRoutes";

  private final RestClient restClient;
  private final String apiKey;

  public GoogleRoutesService(
      RestClient.Builder restClientBuilder,
      @Value("${app.google-maps.routes-api-key:}") String apiKey
  ) {
    this.restClient = restClientBuilder.build();
    this.apiKey = apiKey;
  }

  public RouteEstimate calculate(
      BigDecimal originLatitude,
      BigDecimal originLongitude,
      BigDecimal destinationLatitude,
      BigDecimal destinationLongitude
  ) {
    if (apiKey == null || apiKey.isBlank()) {
      throw ApiException.serviceUnavailable("Google Routes is not configured. Set GOOGLE_MAPS_ROUTES_API_KEY on the backend.");
    }

    Map<String, Object> body = Map.of(
        "origin", location(originLatitude, originLongitude),
        "destination", location(destinationLatitude, destinationLongitude),
        "travelMode", "DRIVE",
        "routingPreference", "TRAFFIC_AWARE"
    );

    JsonNode response;
    try {
      response = restClient.post()
          .uri(ROUTES_ENDPOINT)
          .header("X-Goog-Api-Key", apiKey)
          .header("X-Goog-FieldMask", "routes.distanceMeters,routes.duration")
          .body(body)
          .retrieve()
          .body(JsonNode.class);
    } catch (RestClientResponseException error) {
      throw ApiException.serviceUnavailable("Google Routes could not calculate this trip. Check API enablement, billing, and server-key restrictions.");
    }

    JsonNode route = response == null ? null : response.path("routes").path(0);
    if (route == null || route.isMissingNode()) {
      throw ApiException.badRequest("Google Routes did not find a drivable route between these locations");
    }
    return new RouteEstimate(route.path("distanceMeters").asLong(), route.path("duration").asText());
  }

  private Map<String, Object> location(BigDecimal latitude, BigDecimal longitude) {
    return Map.of("location", Map.of("latLng", Map.of(
        "latitude", latitude.doubleValue(),
        "longitude", longitude.doubleValue()
    )));
  }
}
