# set base image (host OS)
# Pinned to -buster: the floating python:3.8 tag now resolves to Debian 12
# (bookworm), which has no libssl1.1 — a hard dependency of mongodb-org 4.4
# (installed below from a buster repo). Pinning keeps base OS and mongo repo
# on the same Debian release.
FROM python:3.8-buster

RUN rm /bin/sh && ln -s /bin/bash /bin/sh

# Buster is EOL and its packages moved off the live mirrors, so point apt at
# archive.debian.org. Archived Release files are no longer refreshed, so skip
# the Valid-Until check.
RUN sed -i 's|deb.debian.org|archive.debian.org|g; s|security.debian.org|archive.debian.org|g' /etc/apt/sources.list && \
    echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99no-check-valid-until

RUN apt-get -y update
RUN apt-get install -y curl nano wget nginx git

RUN curl -sS https://dl.yarnpkg.com/debian/pubkey.gpg | apt-key add -
RUN echo "deb https://dl.yarnpkg.com/debian/ stable main" | tee /etc/apt/sources.list.d/yarn.list


# Mongo
RUN ln -s /bin/echo /bin/systemctl
RUN wget -qO - https://www.mongodb.org/static/pgp/server-4.4.asc | apt-key add -
RUN echo "deb http://repo.mongodb.org/apt/debian buster/mongodb-org/4.4 main" | tee /etc/apt/sources.list.d/mongodb-org-4.4.list
RUN apt-get -y update
RUN apt-get install -y mongodb-org

# Install Yarn
RUN apt-get install -y yarn

# pip already ships with the python:3.8 image; easy_install no longer exists
# in modern setuptools, so the old `easy_install pip` step is gone.


ENV ENV_TYPE staging
ENV MONGO_HOST mongo
ENV MONGO_PORT 27017
##########

ENV PYTHONPATH=$PYTHONPATH:/src/

# copy the dependencies file to the working directory
COPY src/requirements.txt .

# install dependencies (generous timeout/retries — some wheels are >10MB and
# slow mirrors can stall past pip's 15s default)
RUN pip install --timeout 120 --retries 10 -r requirements.txt
