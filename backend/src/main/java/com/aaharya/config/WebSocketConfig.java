package com.aaharya.config;

import com.aaharya.entity.User;
import com.aaharya.entity.VolunteerAssignment;
import com.aaharya.repository.DeliveryLocationUpdateRepository;
import com.aaharya.repository.UserRepository;
import com.aaharya.repository.VolunteerAssignmentRepository;
import com.aaharya.security.JwtService;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.security.Principal;
import java.util.List;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
  private final JwtService jwtService;
  private final UserRepository users;
  private final VolunteerAssignmentRepository assignments;
  private final DeliveryLocationUpdateRepository locationUpdates;
  private final String[] allowedOrigins;

  public WebSocketConfig(JwtService jwtService, UserRepository users,
                         VolunteerAssignmentRepository assignments,
                         DeliveryLocationUpdateRepository locationUpdates,
                         @Value("${app.cors.allowed-origins:http://localhost:5173}") String allowedOrigins) {
    this.jwtService = jwtService;
    this.users = users;
    this.assignments = assignments;
    this.locationUpdates = locationUpdates;
    this.allowedOrigins = java.util.Arrays.stream(allowedOrigins.split(","))
        .map(String::trim).filter(value -> !value.isEmpty()).toArray(String[]::new);
  }

  @Override
  public void registerStompEndpoints(StompEndpointRegistry registry) {
    registry.addEndpoint("/ws/tracking")
        .setAllowedOrigins(allowedOrigins)
        .withSockJS();
  }

  @Override
  public void configureMessageBroker(MessageBrokerRegistry registry) {
    registry.enableSimpleBroker("/topic");
    registry.setApplicationDestinationPrefixes("/app");
  }

  @Override
  public void configureClientInboundChannel(ChannelRegistration registration) {
    registration.interceptors(new ChannelInterceptor() {
      @Override
      public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
          String authorization = accessor.getFirstNativeHeader("Authorization");
          if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new IllegalArgumentException("Authentication required");
          }
          String token = authorization.substring(7);
          String email;
          try {
            email = jwtService.parse(token).getSubject();
          } catch (Exception exception) {
            throw new IllegalArgumentException("Invalid authentication");
          }
          User user = users.findByEmail(email).orElse(null);
          if (user == null) throw new IllegalArgumentException("User unavailable");
          String principalName = user.getEmail();
          accessor.setUser(new Principal() {
            @Override public String getName() { return principalName; }
          });
        }

        if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
          Principal principal = accessor.getUser();
          String destination = accessor.getDestination();
          if (principal == null || destination == null
              || !destination.startsWith("/topic/tracking/")) {
            throw new IllegalArgumentException("Invalid tracking subscription");
          }
          String idPart = destination.substring(destination.lastIndexOf('/') + 1);
          Long assignmentId;
          try {
            assignmentId = Long.parseLong(idPart);
          } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("Invalid tracking topic");
          }
          VolunteerAssignment assignment = assignments.findById(assignmentId).orElse(null);
          User user = users.findByEmail(principal.getName()).orElse(null);
          if (assignment == null || user == null) {
            throw new IllegalArgumentException("Tracking assignment unavailable");
          }
          boolean authorized = assignment.getDonation().getDonor().getId().equals(user.getId())
              || assignment.getRequest().getRecipient().getId().equals(user.getId())
              || (assignment.getVolunteer() != null && assignment.getVolunteer().getId().equals(user.getId()));
          if (!authorized) throw new IllegalArgumentException("Not authorized for this tracking topic");
        }
        return message;
      }
    });
  }
}
